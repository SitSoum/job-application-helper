import { NextResponse } from "next/server";
import {extractPdfTextInPatches } from "@/lib/pdf/extract";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          error: "No PDF file provided.",
        },
        {
          status: 400,
        }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        {
          error: "Only PDF files are supported.",
        },
        {
          status: 400,
        }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: "PDF file must be smaller than 5 MB.",
        },
        {
          status: 400,
        }
      );
    }

    const text = await extractPdfTextInPatches(file);

    if (!text) {
      return NextResponse.json(
        {
          error: "Could not extract text from this PDF.",
        },
        {
          status: 422,
        }
      );
    }

    return NextResponse.json({
      text,
    });
  } catch (error) {
    console.error("PDF extraction error:", error);

    return NextResponse.json(
      {
        error: "Failed to extract PDF text.",
      },
      {
        status: 500,
      }
    );
  }
}