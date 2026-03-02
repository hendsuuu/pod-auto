"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useToast } from "@/components/brutal/toast";

interface Draft {
  id: string;
  title: string;
  description: string;
  tags: string[];
  price: number;
  isApproved: boolean;
  approvedAt: string | null;
  createdAt: string;
  design: {
    id: string;
    name: string;
    productType: string;
    printFileUrl: string | null;
  };
  _count: { publishJobs: number };
}

const PRODUCT_ICONS: Record<string, string> = {
  TSHIRT: "👕",
  HOODIE: "🧥",
  CREWNECK: "👔",
  STICKER: "🏷️",
  MUG: "☕",
  TOTE_BAG: "👜",
};

export default function DraftsPage() {
  const { addToast } = useToast();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "approved">("all");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchDrafts = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (filter === "approved") params.set("approved", "true");
      if (filter === "pending") params.set("approved", "false");
      const res = await fetch(`/api/listings/drafts?${params}`);
      const data = await res.json();
      if (data.success) setDrafts(data.data.drafts);
    } catch {
      addToast("Failed to load drafts", "error");
    } finally {
      setLoading(false);
    }
  }, [filter, addToast]);

  useEffect(() => {
    fetchDrafts();
  }, [fetchDrafts]);

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/listings/${id}/approve`, {
        method: "POST",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast("Draft approved! Ready to publish.", "success");
      fetchDrafts();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Approve failed", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const handlePublish = async (id: string) => {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/listings/${id}/publish`, {
        method: "POST",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast("Publish job triggered!", "success");
      fetchDrafts();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Publish failed", "error");
    } finally {
      setActionLoading(null);
    }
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
            Listing Drafts
          </h1>
          <p
            style={{
              color: "#666",
              marginTop: "0.25rem",
              fontSize: "0.875rem",
            }}>
            Review and approve listing content before publishing
          </p>
        </div>
        <span className="brutal-badge brutal-badge-secondary">
          {drafts.length} total
        </span>
      </div>

      {/* Filter */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {(
          [
            ["all", "All Drafts"],
            ["pending", "Pending Approval"],
            ["approved", "Approved"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`brutal-btn ${filter === key ? "brutal-btn-primary" : "brutal-btn-outline"}`}
            style={{ fontSize: "0.75rem", padding: "0.5rem 0.875rem" }}>
            {label}
          </button>
        ))}
      </div>

      {/* Drafts Table */}
      {loading ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ color: "#666" }}>Loading drafts…</p>
        </div>
      ) : drafts.length === 0 ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "3rem" }}>
          <span style={{ fontSize: "3rem" }}>📝</span>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              margin: "1rem 0 0.5rem",
            }}>
            No drafts yet
          </h3>
          <p
            style={{
              color: "#666",
              fontSize: "0.875rem",
              maxWidth: 400,
              margin: "0 auto",
            }}>
            Listing drafts are auto-generated after mockup rendering.
          </p>
        </div>
      ) : (
        <table className="brutal-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Product</th>
              <th>Price</th>
              <th>Tags</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {drafts.map((draft) => (
              <tr key={draft.id}>
                <td
                  style={{
                    maxWidth: 250,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}>
                  {draft.title}
                </td>
                <td>
                  {PRODUCT_ICONS[draft.design.productType] || "📦"}{" "}
                  {draft.design.productType}
                </td>
                <td>${draft.price.toFixed(2)}</td>
                <td>
                  <span style={{ fontSize: "0.7rem", color: "#666" }}>
                    {draft.tags.length} tags
                  </span>
                </td>
                <td>
                  <span
                    className={
                      draft.isApproved
                        ? "brutal-badge brutal-badge-success"
                        : "brutal-badge brutal-badge-warning"
                    }
                    style={{ fontSize: "0.65rem" }}>
                    {draft.isApproved ? "Approved" : "Pending"}
                  </span>
                </td>
                <td>
                  <div style={{ display: "flex", gap: "0.25rem" }}>
                    {!draft.isApproved && (
                      <button
                        className="brutal-btn brutal-btn-success"
                        style={{ padding: "0.3rem 0.5rem", fontSize: "0.7rem" }}
                        onClick={() => handleApprove(draft.id)}
                        disabled={actionLoading === draft.id}>
                        {actionLoading === draft.id ? "…" : "✅ Approve"}
                      </button>
                    )}
                    <button
                      className="brutal-btn brutal-btn-primary"
                      style={{ padding: "0.3rem 0.5rem", fontSize: "0.7rem" }}
                      onClick={() => handlePublish(draft.id)}
                      disabled={actionLoading === draft.id}>
                      {actionLoading === draft.id ? "…" : "🚀 Publish"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Info Card */}
      <div className="brutal-card" style={{ marginTop: "1.5rem" }}>
        <h3
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1rem",
            fontWeight: 700,
            marginTop: 0,
            marginBottom: "0.75rem",
          }}>
          ℹ️ How Listing Drafts Work
        </h3>
        <div style={{ fontSize: "0.875rem", color: "#666", lineHeight: 1.7 }}>
          <p style={{ margin: "0 0 0.5rem" }}>
            <strong>1.</strong> After mockups are rendered, the system
            auto-generates a listing draft with title, tags, description, and
            pricing.
          </p>
          <p style={{ margin: "0 0 0.5rem" }}>
            <strong>2.</strong> Review the content and edit if needed.
          </p>
          <p style={{ margin: "0 0 0.5rem" }}>
            <strong>3.</strong> Approve the draft to enable publishing.
          </p>
          <p style={{ margin: 0 }}>
            <strong>4.</strong> Publish to Printify and Etsy with one click.
          </p>
        </div>
      </div>
    </div>
  );
}
