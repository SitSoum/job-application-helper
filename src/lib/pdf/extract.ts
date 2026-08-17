import { extractText } from "unpdf";

export async function extractPdfText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);

  const { text } = await extractText(buffer, {
    mergePages: true,
  });

  return text.trim();
}