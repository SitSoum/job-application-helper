"use client";

import { useState } from "react";
import { FilePdfIcon, UploadSimpleIcon } from "@phosphor-icons/react";

type ApplicationData = {
  jobTitle: string;
  company: string;
  description: string;
  requirements: string;
  cvFile: File | null;
};

export default function ApplyPage() {
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [application, setApplication] = useState<ApplicationData>({
    jobTitle: "",
    company: "",
    description: "",
    requirements: "",
    cvFile: null,
  });

  const canAnalyze =
    application.jobTitle.trim() !== "" && application.cvFile !== null;

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            Job Application Helper
          </h1>

          <p className="mt-2 text-gray-600">
            Tailor your CV and create a job application email with AI.
          </p>
        </div>

        {/* Application Form */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Job Information */}
          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Job Information</h2>

            <div className="mt-6 space-y-5">
              {/* Job Title */}
              <div>
                <label
                  htmlFor="job-title"
                  className="mb-2 block text-sm font-medium"
                >
                  Job / Internship Title
                </label>

                <input
                  id="job-title"
                  type="text"
                  placeholder="e.g. Data Science Intern"
                  value={application.jobTitle}
                  onChange={(event) =>
                    setApplication((prev) => ({
                      ...prev,
                      jobTitle: event.target.value,
                    }))
                  }
                  className="w-full rounded-lg border px-4 py-2.5 outline-none focus:ring-2"
                />
              </div>

              {/* Company */}
              <div>
                <label
                  htmlFor="company"
                  className="mb-2 block text-sm font-medium"
                >
                  Company
                </label>

                <input
                  id="company"
                  type="text"
                  placeholder="e.g. Data Insight Cambodia"
                  value={application.company}
                  onChange={(event) =>
                    setApplication((prev) => ({
                      ...prev,
                      company: event.target.value,
                    }))
                  }
                  className="w-full rounded-lg border px-4 py-2.5 outline-none focus:ring-2"
                />
              </div>

              {/* Job Description */}
              <div>
                <label
                  htmlFor="description"
                  className="mb-2 block text-sm font-medium"
                >
                  Job Description
                </label>

                <textarea
                  id="description"
                  rows={6}
                  placeholder="Paste the job description here..."
                  value={application.description}
                  onChange={(event) =>
                    setApplication((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                  className="w-full resize-none rounded-lg border px-4 py-2.5 outline-none focus:ring-2"
                />
              </div>

              {/* Requirements */}
              <div>
                <label
                  htmlFor="requirements"
                  className="mb-2 block text-sm font-medium"
                >
                  Requirements
                  <span className="ml-2 font-normal text-gray-500">
                    (optional)
                  </span>
                </label>

                <textarea
                  id="requirements"
                  rows={4}
                  placeholder="e.g. Python, SQL, Machine Learning..."
                  className="w-full resize-none rounded-lg border px-4 py-2.5 outline-none focus:ring-2"
                  value={application.requirements}
                  onChange={(event) =>
                    setApplication((prev) => ({
                      ...prev,
                      requirements: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
          </section>

          {/* CV */}
          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Your CV</h2>

            <div className="mt-6">
              <label
                htmlFor="cv-upload"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition hover:bg-gray-50"
              >
                <div className="flex items-center gap-2">
                  <FilePdfIcon size={48} weight="duotone" />
                  <UploadSimpleIcon size={24} weight="bold" />
                </div>

                <p className="mt-4 font-medium">
                  {application.cvFile
                    ? application.cvFile.name
                    : "Upload your CV"}
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  {application.cvFile
                    ? "PDF selected"
                    : "Click to browse • PDF • Max 5 MB"}
                </p>

                <input
                  id="cv-upload"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];

                    if (!file) return;

                    if (file.type !== "application/pdf") {
                      alert("Please upload a PDF file.");
                      return;
                    }

                    if (file.size > 5 * 1024 * 1024) {
                      alert("CV must be smaller than 5 MB.");
                      return;
                    }

                    setApplication((prev) => ({
                      ...prev,
                      cvFile: file,
                    }));
                  }}
                />
              </label>

              {application.cvFile && (
                <button
                  type="button"
                  onClick={() =>
                    setApplication((prev) => ({
                      ...prev,
                      cvFile: null,
                    }))
                  }
                  className="mt-3 text-sm text-red-600 hover:underline"
                >
                  Remove CV
                </button>
              )}
            </div>

            {/* Analyze */}
            <button
              type="button"
              disabled={!canAnalyze}
              className="mt-8 w-full rounded-lg px-4 py-3 font-medium text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              Analyze Application
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}
