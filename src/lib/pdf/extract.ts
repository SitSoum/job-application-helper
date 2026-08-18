// import { extractText } from "unpdf";

// export async function extractPdfText(file: File): Promise<string> {
//   const arrayBuffer = await file.arrayBuffer();
//   const buffer = new Uint8Array(arrayBuffer);

//   const { text } = await extractText(buffer, {
//     mergePages: true,
//   });

//   return text.trim();
// }

// import { PDFExtract } from "pdf.js-extract";

// const pdfExtract = new PDFExtract();

// const MAX_FILE_SIZE = 5 * 1024 * 1024;

// interface PdfTextItem {
//   str: string;
//   x: number;
//   y: number;
//   width: number;
//   height: number;
// }

// interface SpatialBlock {
//   minX: number;
//   maxX: number;
//   minY: number;
//   maxY: number;
//   items: PdfTextItem[];
// }

// /**
//  * Create a spatial block from a PDF text item.
//  */
// function createBlock(item: PdfTextItem): SpatialBlock {
//   return {
//     minX: item.x,
//     maxX: item.x + item.width,
//     minY: item.y,
//     maxY: item.y + item.height,
//     items: [item],
//   };
// }

// /**
//  * Add an item to an existing block.
//  */
// function addItemToBlock(
//   block: SpatialBlock,
//   item: PdfTextItem
// ): void {
//   block.items.push(item);

//   block.minX = Math.min(block.minX, item.x);
//   block.maxX = Math.max(
//     block.maxX,
//     item.x + item.width
//   );

//   block.minY = Math.min(block.minY, item.y);
//   block.maxY = Math.max(
//     block.maxY,
//     item.y + item.height
//   );
// }

// /**
//  * Check whether an item is close to a block.
//  */
// function isCloseToBlock(
//   block: SpatialBlock,
//   item: PdfTextItem,
//   maxDistanceX: number,
//   maxDistanceY: number
// ): boolean {
//   const itemMaxX = item.x + item.width;
//   const itemMaxY = item.y + item.height;

//   const horizontalDistance = Math.max(
//     block.minX - itemMaxX,
//     item.x - block.maxX,
//     0
//   );

//   const verticalDistance = Math.max(
//     block.minY - itemMaxY,
//     item.y - block.maxY,
//     0
//   );

//   return (
//     horizontalDistance <= maxDistanceX &&
//     verticalDistance <= maxDistanceY
//   );
// }

// /**
//  * Group nearby PDF text items into spatial blocks.
//  */
// function groupIntoBlocks(
//   items: PdfTextItem[],
//   maxDistanceX: number,
//   maxDistanceY: number
// ): SpatialBlock[] {
//   const blocks: SpatialBlock[] = [];

//   for (const item of items) {
//     let matchingBlock: SpatialBlock | null = null;

//     for (const block of blocks) {
//       if (
//         isCloseToBlock(
//           block,
//           item,
//           maxDistanceX,
//           maxDistanceY
//         )
//       ) {
//         matchingBlock = block;
//         break;
//       }
//     }

//     if (matchingBlock) {
//       addItemToBlock(matchingBlock, item);
//     } else {
//       blocks.push(createBlock(item));
//     }
//   }

//   return blocks;
// }

// /**
//  * Sort blocks approximately from top-to-bottom
//  * and left-to-right.
//  */
// function sortBlocksInReadingOrder(
//   blocks: SpatialBlock[]
// ): void {
//   blocks.sort((a, b) => {
//     const verticalDifference = Math.abs(
//       a.minY - b.minY
//     );

//     if (verticalDifference < 20) {
//       return a.minX - b.minX;
//     }

//     return a.minY - b.minY;
//   });
// }

// /**
//  * Sort items inside a block and convert them to text.
//  */
// function formatBlock(block: SpatialBlock): string {
//   block.items.sort((a, b) => {
//     const verticalDifference = Math.abs(
//       a.y - b.y
//     );

//     if (verticalDifference < 3) {
//       return a.x - b.x;
//     }

//     return a.y - b.y;
//   });

//   return block.items
//     .map((item) => item.str.trim())
//     .filter(Boolean)
//     .join(" ");
// }

// /**
//  * Extract PDF text while attempting to preserve
//  * spatial relationships between text elements.
//  */
// export async function extractPdfTextInPatches(
//   file: File,
//   maxDistanceX = 35,
//   maxDistanceY = 15
// ): Promise<string> {
//   if (file.type !== "application/pdf") {
//     throw new Error("Only PDF files are supported.");
//   }

//   if (file.size > MAX_FILE_SIZE) {
//     throw new Error(
//       "PDF file must be smaller than 5 MB."
//     );
//   }

//   const arrayBuffer = await file.arrayBuffer();

//   const buffer = Buffer.from(arrayBuffer);

//   const data = await pdfExtract.extractBuffer(
//     buffer,
//     {}
//   );

//   const pages: string[] = [];

//   for (const page of data.pages) {
//     const items = page.content
//       .filter((item) => item.str.trim().length > 0)
//       .map((item) => ({
//         str: item.str,
//         x: item.x,
//         y: item.y,
//         width: item.width,
//         height: item.height,
//       }));

//     const blocks = groupIntoBlocks(
//       items,
//       maxDistanceX,
//       maxDistanceY
//     );

//     sortBlocksInReadingOrder(blocks);

//     const pageText = blocks
//       .map(formatBlock)
//       .filter(Boolean)
//       .join("\n\n");

//     pages.push(pageText);
//   }

//   return pages
//     .filter(Boolean)
//     .join("\n\n")
//     .trim();
// }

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

"SITSOUM\nDAO\nIT Student\n\nE D U C A T I O N\nRoyal University of Phnom Penh (RUPP) -Phnom Penh, Cambodia\nBachelor's degree in information technology engineering\n2024 - present\nAustralian Centre for Education (ACE)\nGeneral English Program\n2024 - present\nTuan Hua Chinese School\nChinese language secondary certificate\ngraduated July, 2023\nBeltie International School\nHigh School Diploma\ngraduated November, 2021\nW O R K E X P E R I E N C E\nSun’s Buns— Part-Time Worker\n2024 – 2025\nAssisted with daily sales operations, food preparation, and morning\nstore cleaning.\nManaged inventory records and tracked stock levels using Google\nSheets.\nSupported daily operations by maintaining an organized and efficient\nwork environment.\nP R O J E C T S\nConsole-based Inventory Management System\n2024 - 2025\nTechnologies:C++ | CSV/Excel | File I/O | Arrays\nDeveloped a console-based inventory management system for\norganizing and tracking product records.\nImplemented CRUD operations to add, view, update, and delete\ninventory data.\nIntegrated CSV/Excel file storage to save and synchronize inventory\nrecords between program sessions.\nApplied file handling and data management techniques to maintain\naccurate and organized inventory information.\nMulti-Function Calculator Application\n2024 - 2025\nTechnologies:Java | Java Swing| MVC Architecture | OOP\nDeveloped a desktop calculator application with a user-friendly\ngraphical interface using Java Swing.\nImplemented multiple calculation modules, including basic\narithmetic, trigonometric calculations, and currency conversion.\nDesigned a modular interface with sidebar-based navigation for\neasy access to different calculator functions.\nApplied MVC architecture, Object-Oriented Programming to\norganize the application and improve maintainability.\n\nC O N T A C T\n+855 98 246 000\nsummersoum513@gmail.com\nhttps://github.com/SitSoum\nkhan 7 makara, Phnom Penh, Cambodia\nA B O U T M E\nI'm a Motivated Information Technology\nEngineering student with a foundational\nunderstanding of software and web\napplication development. Currently seeking an\nAndroid Development Internship to gain\nhands-on industry experience, strengthen my\nmobile development skills, and learn from\nexperienced professionals. Eager to learn new\ntechnologies, contribute to team projects, and\ndevelop my skills in a professional\nenvironment.\nS K I L L S\nMobile Development\nAndroid Development\nFlutter\nProgramming Languages\nKotlin\nJava\nDart\nPython\nC\nC++\nPHP\nJavascript\nWeb Development\nLaravel\nNext.js\nTailwind CSS\nVersion Control & Collaboration\nGit, GitHub\n\nL A N G U A G E\nKhmer (Native)\nEnglish (Conversation)\nChinese (Conversation)\nR E F E R E N C E\nMr. Bun Leap\nMobile Development Lecturer\nRoyal University of Phnom Penh\nPhone: +855 69 694 999\nLecturer — taught Mobile Development,\nFlutter, and Android Development\n\nRUPP University Information Assistant\n2025 - 2026\nTechnologies:Python | FastAPI | LangChain | Ollama | FAISS | RAG |\nVector Embeddings\nKey features:\nDeveloped an AI-powered university information assistant that\nhelps users quickly find information about academic programs,\ntuition fees, scholarships, curricula, faculties, and departments.\nBuilt a Retrieval-Augmented Generation (RAG) pipeline to retrieve\nrelevant university information and generate contextual responses.\nImplemented conversational context handling to provide more\nrelevant answers based on previous user interactions.\nDeveloped a FastAPI backend to provide the assistant's functionality\nthrough an API.\nMulti-Pharmacy E-Commerce Platform\n2025 - 2026\nTechnologies:Next.js | Laravel | MySQL | Stripe | REST API | OTP\nAuthentication\nDeveloped a multi-vendor e-commerce platform connecting\ncustomers with multiple pharmacies through a centralized online\nmarketplace.\nImplemented OTP-based authentication and role-based access\ncontrol for customers, pharmacy staff, and administrators.\nBuilt core e-commerce features including product browsing,\nshopping cart, checkout, order tracking, and pharmacy\nmanagement.\nIntegrated Stripe payment processing and refund management to\nsupport secure online transactions.\nImplemented an admin pharmacy verification system to ensure\npharmacies are reviewed and approved before joining the\nmarketplace.\nDeveloped an email notification system to keep customers,\npharmacies, and administrators informed about relevant activities\nand order updates.\nFace Recognition-Based Classroom Attendance System\n2025 - 2026\nTechnologies:Python | YOLO | DeepFace | OpenCV | Supabase | Vector\nDatabase | Computer Vision | Deep Learning\nDeveloped an automated classroom attendance system using\ncomputer vision and face recognition to identify students and\nrecord attendance.\nImplemented real-time face detection and recognition using\nwebcam and IP camera feeds.\nGenerated and stored facial embeddings from student images in a\nvector database for similarity-based identity matching.\nAutomated attendance records by storing recognized student data\nin a Supabase cloud database.\nImplemented Excel export functionality to generate attendance\nrecords from stored database data."