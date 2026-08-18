
import { PDFExtract } from "pdf.js-extract";

const pdfExtract = new PDFExtract();

const MAX_FILE_SIZE = 5 * 1024 * 1024;

interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TextWord extends PdfTextItem {
  endX: number;
  centerY: number;
}

interface TextLine {
  items: TextWord[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  centerY: number;
}

interface TextBlock {
  lines: TextLine[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/*
 * ---------------------------------------------------------
 * Basic geometry helpers
 * ---------------------------------------------------------
 */

function horizontalGap(
  a: PdfTextItem,
  b: PdfTextItem
): number {
  const aEnd = a.x + a.width;
  const bEnd = b.x + b.width;

  if (aEnd < b.x) {
    return b.x - aEnd;
  }

  if (bEnd < a.x) {
    return a.x - bEnd;
  }

  return 0;
}

function verticalGap(
  a: PdfTextItem,
  b: PdfTextItem
): number {
  const aEnd = a.y + a.height;
  const bEnd = b.y + b.height;

  if (aEnd < b.y) {
    return b.y - aEnd;
  }

  if (bEnd < a.y) {
    return a.y - bEnd;
  }

  return 0;
}

/*
 * ---------------------------------------------------------
 * STEP 1
 * Normalize PDF items
 * ---------------------------------------------------------
 */

function normalizeItems(
  items: PdfTextItem[]
): PdfTextItem[] {
  return items
    .map((item) => ({
      str: item.str.replace(/\s+/g, " ").trim(),
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
    }))
    .filter((item) => item.str.length > 0);
}

/*
 * ---------------------------------------------------------
 * STEP 2
 * Reconstruct words
 *
 * Handles PDFs where words are split:
 *
 * "Py" + "thon" -> "Python"
 * "L angChain"   -> "LangChain"
 *
 * But preserves normal word spacing.
 * ---------------------------------------------------------
 */

function reconstructWords(
  items: PdfTextItem[]
): TextWord[] {
  const sorted = [...items].sort((a, b) => {
    const yDifference = Math.abs(a.y - b.y);

    if (yDifference < Math.max(a.height, b.height) * 0.5) {
      return a.x - b.x;
    }

    return a.y - b.y;
  });

  const words: TextWord[] = [];

  for (const item of sorted) {
    const previous = words[words.length - 1];

    if (!previous) {
      words.push({
        ...item,
        endX: item.x + item.width,
        centerY: item.y + item.height / 2,
      });

      continue;
    }

    const sameLine =
      Math.abs(
        previous.centerY -
          (item.y + item.height / 2)
      ) <=
      Math.max(previous.height, item.height) * 0.6;

    if (!sameLine) {
      words.push({
        ...item,
        endX: item.x + item.width,
        centerY: item.y + item.height / 2,
      });

      continue;
    }

    const gap = item.x - previous.endX;

    /*
     * Estimate character width.
     *
     * If the gap is very small, the PDF probably split
     * one word into multiple text objects.
     */
    const averageCharWidth =
      previous.width /
      Math.max(previous.str.length, 1);

    const joinThreshold = Math.max(
      2,
      averageCharWidth * 0.7
    );

    if (gap >= 0 && gap <= joinThreshold) {
      previous.str += item.str;
      previous.width =
        item.x + item.width - previous.x;
      previous.endX = item.x + item.width;

      continue;
    }

    words.push({
      ...item,
      endX: item.x + item.width,
      centerY: item.y + item.height / 2,
    });
  }

  return words;
}

/*
 * ---------------------------------------------------------
 * STEP 3
 * Reconstruct lines
 * ---------------------------------------------------------
 */

function reconstructLines(
  words: TextWord[]
): TextLine[] {
  const lines: TextLine[] = [];

  const sorted = [...words].sort(
    (a, b) => a.centerY - b.centerY
  );

  for (const word of sorted) {
    let bestLine: TextLine | null = null;

    let smallestDistance = Infinity;

    for (const line of lines) {
      const distance = Math.abs(
        line.centerY - word.centerY
      );

      const tolerance =
        Math.max(
          word.height,
          line.maxY - line.minY
        ) * 0.65;

      if (
        distance <= tolerance &&
        distance < smallestDistance
      ) {
        /*
         * Prevent two distant columns with identical
         * Y coordinates from becoming one line.
         */
        const overlapsHorizontally =
          word.x <= line.maxX + 20 &&
          word.x + word.width >= line.minX - 20;

        if (overlapsHorizontally) {
          bestLine = line;
          smallestDistance = distance;
        }
      }
    }

    if (!bestLine) {
      lines.push({
        items: [word],
        minX: word.x,
        maxX: word.x + word.width,
        minY: word.y,
        maxY: word.y + word.height,
        centerY: word.centerY,
      });

      continue;
    }

    bestLine.items.push(word);

    bestLine.minX = Math.min(
      bestLine.minX,
      word.x
    );

    bestLine.maxX = Math.max(
      bestLine.maxX,
      word.x + word.width
    );

    bestLine.minY = Math.min(
      bestLine.minY,
      word.y
    );

    bestLine.maxY = Math.max(
      bestLine.maxY,
      word.y + word.height
    );

    bestLine.centerY =
      (bestLine.minY + bestLine.maxY) / 2;
  }

  /*
   * Sort words inside each line.
   */
  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
  }

  /*
   * Sort lines vertically.
   */
  lines.sort((a, b) => {
    return a.centerY - b.centerY;
  });

  return lines;
}

/*
 * ---------------------------------------------------------
 * STEP 4
 * Convert lines to text
 *
 * Decide whether two words need a space based on
 * their actual horizontal distance.
 * ---------------------------------------------------------
 */

function lineToText(line: TextLine): string {
  let result = "";

  for (let i = 0; i < line.items.length; i++) {
    const current = line.items[i];

    if (i === 0) {
      result = current.str;
      continue;
    }

    const previous = line.items[i - 1];

    const gap = current.x - previous.endX;

    const averageCharWidth =
      previous.width /
      Math.max(previous.str.length, 1);

    const spaceThreshold = Math.max(
      2,
      averageCharWidth * 0.45
    );

    if (gap > spaceThreshold) {
      result += " ";
    }

    result += current.str;
  }

  return result.trim();
}

/*
 * ---------------------------------------------------------
 * STEP 5
 * Detect blocks dynamically
 *
 * We do NOT assume:
 *
 * left column
 * right column
 *
 * Instead, blocks are created based on vertical/horizontal
 * proximity.
 * ---------------------------------------------------------
 */

function createBlocks(
  lines: TextLine[]
): TextBlock[] {
  const blocks: TextBlock[] = [];

  for (const line of lines) {
    let bestBlock: TextBlock | null = null;

    let smallestDistance = Infinity;

    for (const block of blocks) {
      const verticalDistance = Math.max(
        block.minY - line.maxY,
        line.minY - block.maxY,
        0
      );

      const horizontalOverlap =
        line.minX <= block.maxX &&
        line.maxX >= block.minX;

      /*
       * Lines directly below one another and sharing
       * horizontal space are likely part of the same block.
       */
      if (
        horizontalOverlap &&
        verticalDistance <= 30
      ) {
        if (
          verticalDistance <
          smallestDistance
        ) {
          bestBlock = block;
          smallestDistance = verticalDistance;
        }
      }
    }

    if (!bestBlock) {
      blocks.push({
        lines: [line],
        minX: line.minX,
        maxX: line.maxX,
        minY: line.minY,
        maxY: line.maxY,
      });

      continue;
    }

    bestBlock.lines.push(line);

    bestBlock.minX = Math.min(
      bestBlock.minX,
      line.minX
    );

    bestBlock.maxX = Math.max(
      bestBlock.maxX,
      line.maxX
    );

    bestBlock.minY = Math.min(
      bestBlock.minY,
      line.minY
    );

    bestBlock.maxY = Math.max(
      bestBlock.maxY,
      line.maxY
    );
  }

  return blocks;
}

/*
 * ---------------------------------------------------------
 * STEP 6
 * Detect likely column structure
 *
 * We don't hard-code 2 columns.
 *
 * We simply detect large horizontal gaps between blocks.
 * ---------------------------------------------------------
 */

function sortBlocks(
  blocks: TextBlock[]
): TextBlock[] {
  return [...blocks].sort((a, b) => {
    const verticalDistance =
      Math.abs(a.minY - b.minY);

    /*
     * If blocks begin at roughly the same vertical
     * position, read left -> right.
     */
    if (verticalDistance < 25) {
      return a.minX - b.minX;
    }

    return a.minY - b.minY;
  });
}

/*
 * ---------------------------------------------------------
 * STEP 7
 * Format a block
 * ---------------------------------------------------------
 */

function blockToText(
  block: TextBlock
): string {
  const lines = [...block.lines].sort(
    (a, b) => a.minY - b.minY
  );

  return lines
    .map(lineToText)
    .filter(Boolean)
    .join("\n");
}

/*
 * ---------------------------------------------------------
 * Main extraction function
 * ---------------------------------------------------------
 */

export async function extractPdfTextInPatches(
  file: File
): Promise<string> {
  if (file.type !== "application/pdf") {
    throw new Error(
      "Only PDF files are supported."
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      "PDF must be smaller than 5 MB."
    );
  }

  const arrayBuffer =
    await file.arrayBuffer();

  const buffer = Buffer.from(arrayBuffer);

  const data =
    await pdfExtract.extractBuffer(
      buffer,
      {}
    );

  const pages: string[] = [];

  for (const page of data.pages) {
    const rawItems =
      page.content as PdfTextItem[];

    const normalized =
      normalizeItems(rawItems);

    const words =
      reconstructWords(normalized);

    const lines =
      reconstructLines(words);

    const blocks =
      createBlocks(lines);

    const orderedBlocks =
      sortBlocks(blocks);

    const pageText =
      orderedBlocks
        .map(blockToText)
        .filter(Boolean)
        .join("\n\n");

    pages.push(pageText);
  }

  return pages
    .filter(Boolean)
    .join("\n\n")
    .trim();
}

