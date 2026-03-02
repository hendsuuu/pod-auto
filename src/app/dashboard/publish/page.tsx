"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useToast } from "@/components/brutal/toast";

interface PublishJob {
  id: string;
  status: string;
  platform: string;
  attempts: number;
  maxAttempts: number;
  etsyListingId: string | null;
  printifyProductId: string | null;
  lastError: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  design: { id: string; name: string; productType: string };
  listingDraft: { id: string; title: string };
}

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "brutal-badge brutal-badge-warning" },
  IN_PROGRESS: {
    label: "In Progress",
    className: "brutal-badge brutal-badge-accent",
  },
  SUCCESS: { label: "Success", className: "brutal-badge brutal-badge-success" },
  FAILED: { label: "Failed", className: "brutal-badge brutal-badge-danger" },
  RETRYING: {
    label: "Retrying",
    className: "brutal-badge brutal-badge-accent",
  },
};

export default function PublishPage() {
  const { addToast } = useToast();
  const [jobs, setJobs] = useState<PublishJob[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch("/api/listings/drafts?limit=100");
      const data = await res.json();
      // We need to get publish jobs — let's fetch them from drafts that have jobs
      if (data.success) {
        // Collect all publish jobs from all drafts
        const allJobs: PublishJob[] = [];
        for (const draft of data.data.drafts || []) {
          if (draft.publishJobs) {
            for (const job of draft.publishJobs) {
              allJobs.push({
                ...job,
                design: draft.design,
                listingDraft: draft,
              });
            }
          }
        }
        setJobs(allJobs);
      }
    } catch {
      addToast("Failed to load publish jobs", "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const statusCounts = {
    PENDING: jobs.filter((j) => j.status === "PENDING").length,
    IN_PROGRESS: jobs.filter((j) => j.status === "IN_PROGRESS").length,
    SUCCESS: jobs.filter((j) => j.status === "SUCCESS").length,
    FAILED: jobs.filter((j) => j.status === "FAILED").length,
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
        }}>
        <div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.75rem",
              fontWeight: 700,
              margin: 0,
            }}>
            Publish
          </h1>
          <p
            style={{
              color: "#666",
              marginTop: "0.25rem",
              fontSize: "0.875rem",
            }}>
            Track publish jobs across Printify and Etsy
          </p>
        </div>
      </div>

      {/* Status Summary */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}>
        {(["PENDING", "IN_PROGRESS", "SUCCESS", "FAILED"] as const).map(
          (status) => (
            <div
              key={status}
              className="brutal-card"
              style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: "2rem",
                  fontWeight: 700,
                  fontFamily: "var(--font-display)",
                }}>
                {statusCounts[status]}
              </div>
              <span className={STATUS_BADGES[status].className}>
                {STATUS_BADGES[status].label}
              </span>
            </div>
          ),
        )}
      </div>

      {/* Publish Jobs Table */}
      {loading ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ color: "#666" }}>Loading publish jobs…</p>
        </div>
      ) : jobs.length === 0 ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "3rem" }}>
          <span style={{ fontSize: "3rem" }}>🚀</span>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              margin: "1rem 0 0.5rem",
            }}>
            No publish jobs yet
          </h3>
          <p
            style={{
              color: "#666",
              fontSize: "0.875rem",
              maxWidth: 400,
              margin: "0 auto",
            }}>
            Approve listing drafts and click Publish to get started.
          </p>
        </div>
      ) : (
        <table className="brutal-table">
          <thead>
            <tr>
              <th>Design</th>
              <th>Platform</th>
              <th>Status</th>
              <th>Attempts</th>
              <th>External ID</th>
              <th>Started</th>
              <th>Error</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td
                  style={{
                    maxWidth: 200,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}>
                  {job.design?.name || job.listingDraft?.title || "—"}
                </td>
                <td>
                  <span
                    className="brutal-badge brutal-badge-secondary"
                    style={{ fontSize: "0.65rem" }}>
                    {job.platform}
                  </span>
                </td>
                <td>
                  <span
                    className={
                      STATUS_BADGES[job.status]?.className || "brutal-badge"
                    }
                    style={{ fontSize: "0.65rem" }}>
                    {STATUS_BADGES[job.status]?.label || job.status}
                  </span>
                </td>
                <td>
                  {job.attempts}/{job.maxAttempts}
                </td>
                <td style={{ fontSize: "0.75rem" }}>
                  {job.printifyProductId || job.etsyListingId || "—"}
                </td>
                <td style={{ fontSize: "0.75rem" }}>
                  {job.startedAt
                    ? new Date(job.startedAt).toLocaleString()
                    : "—"}
                </td>
                <td
                  style={{
                    fontSize: "0.7rem",
                    color: "#c00",
                    maxWidth: 200,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}>
                  {job.lastError || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
