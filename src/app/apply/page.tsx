"use client";

import { useState } from "react";
import CvUpload from "@/components/application/CvUpload";


type ApplicationData = {
  jobTitle: string;
  company: string;
  description: string;
  requirements: string;
  cvFile: File | null;
};

export default function ApplyPage() {
  const [application, setApplication] = useState<ApplicationData>({
    jobTitle: "",
    company: "",
    description: "",
    requirements: "",
    cvFile: null,
  });

  const canAnalyze =
    application.jobTitle.trim() !== "" && application.cvFile !== null;

    const handleExtract = async () => {
  if (!application.cvFile) {
    return;
  }

  const formData = new FormData();

  formData.append("file", application.cvFile);

  const response = await fetch("/api/cv/extract", {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  console.log(data);
};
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
              <CvUpload
                file={application.cvFile}
                onChange={(file) =>
                  setApplication((prev) => ({
                    ...prev,
                    cvFile: file,
                  }))
                }
                onRemove={() =>
                  setApplication((prev) => ({
                    ...prev,
                    cvFile: null,
                  }))
                }
              />
            </div>

            {/* Analyze */}
            {/* <button
              type="button"
              disabled={!canAnalyze}
              className="mt-8 w-full rounded-lg px-4 py-3 font-medium text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              Analyze Application
            </button> */}
            <button
  type="button"
  disabled={!application.cvFile}
  onClick={handleExtract}
  className="mt-8 w-full rounded-lg px-4 py-3 font-medium text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
>
  Extract CV Text
</button>
          </section>
        </div>
      </div>
    </main>
  );
}
