"use client";

import { FilePdfIcon, UploadSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useState } from "react";

type CvUploadProps = {
  file: File | null;
  onChange: (file: File) => void;
  onRemove: () => void;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function CvUpload({ file, onChange, onRemove }: CvUploadProps) {
  const [error, setError] = useState("");

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setError("");

    if (selectedFile.type !== "application/pdf") {
      setError("Please upload a PDF file.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("CV must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    onChange(selectedFile);
  };

  return (
    <div>
      <label
        htmlFor="cv-upload"
        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition hover:bg-gray-50"
      >
        {file ? (
          <>
            <FilePdfIcon size={48} weight="duotone" />

            <p className="mt-4 max-w-full truncate font-medium">{file.name}</p>

            <p className="mt-2 text-sm text-gray-500">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <FilePdfIcon size={48} weight="duotone" />

              <UploadSimpleIcon size={24} weight="bold" />
            </div>

            <p className="mt-4 font-medium">Upload your CV</p>

            <p className="mt-2 text-sm text-gray-500">
              Click to browse • PDF • Max 5 MB
            </p>
          </>
        )}

        <input
          id="cv-upload"
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={handleFileChange}
        />
      </label>

      {file && (
        <button
          type="button"
          onClick={onRemove}
          className="mt-3 flex items-center gap-1 text-sm text-red-600 hover:underline"
        >
          <XIcon size={16} />
          Remove CV
        </button>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
