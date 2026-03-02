"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { BrutalModal } from "@/components/brutal/modal";
import { useToast } from "@/components/brutal/toast";

interface DesignAsset {
  id: string;
  type: string;
  url: string;
  metadata: { productType?: string; colorKey?: string } | null;
}

interface Design {
  id: string;
  name: string;
  status: string;
  printFileUrl: string | null;
  productType: string;
  quote: string | null;
  createdAt: string;
  approvedAt: string | null;
  rejectedAt: string | null;
  concept: { id: string; seoKeywords: string[] } | null;
  assets?: DesignAsset[];
  _count: { assets: number; listingDrafts: number };
}

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "brutal-badge brutal-badge-warning" },
  PENDING_REVIEW: {
    label: "Pending Review",
    className: "brutal-badge brutal-badge-accent",
  },
  APPROVED: {
    label: "Approved",
    className: "brutal-badge brutal-badge-success",
  },
  REJECTED: {
    label: "Rejected",
    className: "brutal-badge brutal-badge-danger",
  },
};

const PRODUCT_ICONS: Record<string, string> = {
  TSHIRT: "👕",
  HOODIE: "🧥",
  CREWNECK: "👔",
  STICKER: "🏷️",
  MUG: "☕",
  TOTE_BAG: "👜",
};

export default function DesignsPage() {
  const { addToast } = useToast();
  const [designs, setDesigns] = useState<Design[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDesign, setSelectedDesign] = useState<Design | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [actionLoading, setActionLoading] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [deleteAllStatus, setDeleteAllStatus] = useState<string | null>(null);
  const [previewMockup, setPreviewMockup] = useState<DesignAsset | null>(null);

  const fetchDesigns = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (filter !== "ALL") params.set("status", filter);
      const res = await fetch(`/api/designs?${params}`);
      const data = await res.json();
      if (data.success) setDesigns(data.data.designs);
    } catch {
      addToast("Failed to load designs", "error");
    } finally {
      setLoading(false);
    }
  }, [filter, addToast]);

  useEffect(() => {
    fetchDesigns();
  }, [fetchDesigns]);

  const handleApprove = async (id: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/designs/${id}/approve`, { method: "POST" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast("Design approved! Mockup rendering started.", "success");
      setSelectedDesign(null);
      fetchDesigns();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Approve failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (id: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/designs/${id}/reject`, { method: "POST" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast("Design rejected.", "info");
      setSelectedDesign(null);
      fetchDesigns();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Reject failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteOne = async (id: string) => {
    if (
      !window.confirm(
        "Delete this design? This will also remove all mockups, drafts, and R2 files.",
      )
    )
      return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/designs/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast(
        `Design deleted (${data.data.assetsRemoved} assets removed)`,
        "success",
      );
      setSelectedDesign(null);
      fetchDesigns();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteAll = async (statusFilter?: string) => {
    setActionLoading(true);
    try {
      const params = new URLSearchParams({ confirm: "true" });
      if (statusFilter && statusFilter !== "ALL")
        params.set("status", statusFilter);
      const res = await fetch(`/api/designs?${params}`, { method: "DELETE" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast(
        `Deleted ${data.data.deleted} designs (${data.data.assetsRemoved} R2 files removed)`,
        "success",
      );
      setShowDeleteAllModal(false);
      setDeleteAllStatus(null);
      fetchDesigns();
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Bulk delete failed",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const filteredDesigns =
    filter === "ALL" ? designs : designs.filter((d) => d.status === filter);

  // Collect mockups from selected design
  const selectedMockups =
    selectedDesign?.assets?.filter((a) => a.type === "MOCKUP") || [];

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
            Designs
          </h1>
          <p
            style={{
              color: "#666",
              marginTop: "0.25rem",
              fontSize: "0.875rem",
            }}>
            Review, approve, reject, or delete generated designs
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <span className="brutal-badge brutal-badge-secondary">
            {designs.length} total
          </span>
          {designs.length > 0 && (
            <button
              className="brutal-btn brutal-btn-danger"
              style={{ fontSize: "0.75rem", padding: "0.5rem 0.75rem" }}
              onClick={() => setShowDeleteAllModal(true)}>
              🗑️ Delete All
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
        }}>
        {["ALL", "PENDING_REVIEW", "APPROVED", "REJECTED", "DRAFT"].map(
          (status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`brutal-btn ${filter === status ? "brutal-btn-primary" : "brutal-btn-outline"}`}
              style={{ fontSize: "0.75rem", padding: "0.5rem 0.875rem" }}>
              {status === "ALL"
                ? "All"
                : STATUS_BADGES[status]?.label || status}
            </button>
          ),
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ color: "#666" }}>Loading designs…</p>
        </div>
      ) : filteredDesigns.length === 0 ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "3rem" }}>
          <span style={{ fontSize: "4rem" }}>🎨</span>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              margin: "1rem 0 0.5rem",
            }}>
            No designs yet
          </h3>
          <p
            style={{
              color: "#666",
              fontSize: "0.875rem",
              maxWidth: 400,
              margin: "0 auto",
            }}>
            Designs will appear here after uploading references and running the
            pipeline.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: "1rem",
          }}>
          {filteredDesigns.map((design) => (
            <div
              key={design.id}
              className="brutal-card"
              style={{
                padding: 0,
                overflow: "hidden",
                cursor: "pointer",
                position: "relative",
              }}
              onClick={() => setSelectedDesign(design)}>
              {/* Delete button on card */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteOne(design.id);
                }}
                style={{
                  position: "absolute",
                  top: 8,
                  right: 8,
                  zIndex: 2,
                  background: "rgba(0,0,0,0.6)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "50%",
                  width: 28,
                  height: 28,
                  fontSize: "0.8rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                title="Delete design">
                ✕
              </button>
              {design.printFileUrl ? (
                <Image
                  src={design.printFileUrl}
                  alt={design.name}
                  width={300}
                  height={200}
                  style={{
                    width: "100%",
                    height: 200,
                    objectFit: "cover",
                    borderBottom: "3px solid var(--border)",
                    background: "#333",
                  }}
                  unoptimized
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: 200,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#eee",
                    borderBottom: "3px solid var(--border)",
                  }}>
                  <span style={{ fontSize: "3rem" }}>🎨</span>
                </div>
              )}
              <div style={{ padding: "0.75rem" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    marginBottom: "0.25rem",
                  }}>
                  <span>{PRODUCT_ICONS[design.productType] || "📦"}</span>
                  <h3
                    style={{
                      fontFamily: "var(--font-display)",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      margin: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}>
                    {design.name}
                  </h3>
                </div>
                {design.quote && (
                  <p
                    style={{
                      fontSize: "0.75rem",
                      color: "#666",
                      margin: "0.25rem 0",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}>
                    &quot;{design.quote}&quot;
                  </p>
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: "0.5rem",
                  }}>
                  <span
                    className={
                      STATUS_BADGES[design.status]?.className || "brutal-badge"
                    }
                    style={{ fontSize: "0.6rem" }}>
                    {STATUS_BADGES[design.status]?.label || design.status}
                  </span>
                  <span style={{ fontSize: "0.65rem", color: "#999" }}>
                    {design._count.assets} mockups
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Design Modal */}
      <BrutalModal
        isOpen={!!selectedDesign && !previewMockup}
        onClose={() => setSelectedDesign(null)}
        title="Review Design"
        actions={
          selectedDesign ? (
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button
                className="brutal-btn brutal-btn-danger"
                onClick={() => handleDeleteOne(selectedDesign.id)}
                disabled={actionLoading}
                style={{ fontSize: "0.8rem" }}>
                🗑️ Delete
              </button>
              {selectedDesign.status === "PENDING_REVIEW" && (
                <>
                  <button
                    className="brutal-btn brutal-btn-danger"
                    onClick={() => handleReject(selectedDesign.id)}
                    disabled={actionLoading}>
                    {actionLoading ? "…" : "❌ Reject"}
                  </button>
                  <button
                    className="brutal-btn brutal-btn-success"
                    onClick={() => handleApprove(selectedDesign.id)}
                    disabled={actionLoading}>
                    {actionLoading ? "…" : "✅ Approve"}
                  </button>
                </>
              )}
              {selectedDesign.status !== "PENDING_REVIEW" && (
                <button
                  className="brutal-btn brutal-btn-outline"
                  onClick={() => setSelectedDesign(null)}>
                  Close
                </button>
              )}
            </div>
          ) : undefined
        }>
        {selectedDesign && (
          <div>
            {selectedDesign.printFileUrl && (
              <Image
                src={selectedDesign.printFileUrl}
                alt={selectedDesign.name}
                width={500}
                height={400}
                style={{
                  width: "100%",
                  maxHeight: 400,
                  objectFit: "contain",
                  borderRadius: 8,
                  marginBottom: "1rem",
                  background: "#333",
                }}
                unoptimized
              />
            )}
            <h4
              style={{
                fontFamily: "var(--font-display)",
                margin: "0 0 0.25rem",
              }}>
              {selectedDesign.name}
            </h4>
            {selectedDesign.quote && (
              <p
                style={{
                  fontSize: "0.85rem",
                  color: "#666",
                  fontStyle: "italic",
                  margin: "0 0 0.75rem",
                }}>
                &quot;{selectedDesign.quote}&quot;
              </p>
            )}
            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                flexWrap: "wrap",
                marginBottom: "0.75rem",
              }}>
              <span
                className={STATUS_BADGES[selectedDesign.status]?.className}
                style={{ fontSize: "0.7rem" }}>
                {STATUS_BADGES[selectedDesign.status]?.label}
              </span>
              <span
                className="brutal-badge brutal-badge-secondary"
                style={{ fontSize: "0.7rem" }}>
                {PRODUCT_ICONS[selectedDesign.productType]}{" "}
                {selectedDesign.productType}
              </span>
              <span className="brutal-badge" style={{ fontSize: "0.7rem" }}>
                {selectedDesign._count.assets} mockups •{" "}
                {selectedDesign._count.listingDrafts} drafts
              </span>
            </div>

            {/* Mockup gallery within design modal */}
            {selectedMockups.length > 0 && (
              <div style={{ marginTop: "0.75rem" }}>
                <h5
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "0.85rem",
                    margin: "0 0 0.5rem",
                  }}>
                  🖼️ Mockups ({selectedMockups.length})
                </h5>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fill, minmax(100px, 1fr))",
                    gap: "0.5rem",
                  }}>
                  {selectedMockups.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        cursor: "pointer",
                        border: "2px solid var(--border)",
                        borderRadius: 6,
                        overflow: "hidden",
                        transition: "transform 0.15s",
                      }}
                      onClick={() => setPreviewMockup(m)}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.transform = "scale(1.05)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.transform = "scale(1)")
                      }>
                      <Image
                        src={m.url}
                        alt={`${m.metadata?.productType || ""} ${m.metadata?.colorKey || ""}`}
                        width={120}
                        height={120}
                        style={{
                          width: "100%",
                          height: 100,
                          objectFit: "cover",
                        }}
                        unoptimized
                      />
                      <div
                        style={{
                          padding: "0.25rem",
                          fontSize: "0.6rem",
                          color: "#666",
                          textAlign: "center",
                        }}>
                        {m.metadata?.colorKey || "mockup"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedDesign.status === "PENDING_REVIEW" && (
              <p
                style={{
                  fontSize: "0.8rem",
                  color: "#888",
                  marginTop: "0.75rem",
                }}>
                Approving this design will automatically trigger mockup
                rendering.
              </p>
            )}
          </div>
        )}
      </BrutalModal>

      {/* Mockup Preview Modal */}
      <BrutalModal
        isOpen={!!previewMockup}
        onClose={() => setPreviewMockup(null)}
        title="Mockup Preview"
        actions={
          <button
            className="brutal-btn brutal-btn-outline"
            onClick={() => setPreviewMockup(null)}>
            Close
          </button>
        }>
        {previewMockup && (
          <div style={{ textAlign: "center" }}>
            <Image
              src={previewMockup.url}
              alt="Mockup preview"
              width={800}
              height={800}
              style={{
                width: "100%",
                maxHeight: "70vh",
                objectFit: "contain",
                borderRadius: 8,
                border: "2px solid var(--border)",
              }}
              unoptimized
            />
            <div
              style={{
                marginTop: "0.75rem",
                display: "flex",
                gap: "0.5rem",
                justifyContent: "center",
                flexWrap: "wrap",
              }}>
              {previewMockup.metadata?.productType && (
                <span
                  className="brutal-badge brutal-badge-secondary"
                  style={{ fontSize: "0.7rem" }}>
                  {PRODUCT_ICONS[previewMockup.metadata.productType] || "📦"}{" "}
                  {previewMockup.metadata.productType}
                </span>
              )}
              {previewMockup.metadata?.colorKey && (
                <span className="brutal-badge" style={{ fontSize: "0.7rem" }}>
                  {previewMockup.metadata.colorKey}
                </span>
              )}
            </div>
          </div>
        )}
      </BrutalModal>

      {/* Delete All Confirmation Modal */}
      <BrutalModal
        isOpen={showDeleteAllModal}
        onClose={() => {
          setShowDeleteAllModal(false);
          setDeleteAllStatus(null);
        }}
        title="🗑️ Delete Designs"
        actions={
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              className="brutal-btn brutal-btn-outline"
              onClick={() => {
                setShowDeleteAllModal(false);
                setDeleteAllStatus(null);
              }}
              disabled={actionLoading}>
              Cancel
            </button>
            <button
              className="brutal-btn brutal-btn-danger"
              onClick={() => handleDeleteAll(deleteAllStatus || undefined)}
              disabled={actionLoading || !deleteAllStatus}>
              {actionLoading
                ? "Deleting…"
                : `Delete ${deleteAllStatus && deleteAllStatus !== "ALL" ? STATUS_BADGES[deleteAllStatus]?.label : "All"}`}
            </button>
          </div>
        }>
        <div>
          <p
            style={{ fontSize: "0.9rem", marginBottom: "1rem", color: "#666" }}>
            This will permanently delete designs, their mockups, listing drafts,
            and all R2 files. This action cannot be undone.
          </p>
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "wrap",
              marginBottom: "1rem",
            }}>
            {["ALL", "REJECTED", "DRAFT", "PENDING_REVIEW", "APPROVED"].map(
              (s) => (
                <button
                  key={s}
                  onClick={() => setDeleteAllStatus(s)}
                  className={`brutal-btn ${deleteAllStatus === s ? "brutal-btn-danger" : "brutal-btn-outline"}`}
                  style={{ fontSize: "0.75rem", padding: "0.4rem 0.7rem" }}>
                  {s === "ALL"
                    ? `All (${designs.length})`
                    : `${STATUS_BADGES[s]?.label} (${designs.filter((d) => d.status === s).length})`}
                </button>
              ),
            )}
          </div>
          {deleteAllStatus && (
            <div
              style={{
                padding: "0.75rem",
                background: "#FFF3F3",
                border: "2px solid #FA6868",
                borderRadius: 8,
              }}>
              <p
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  margin: 0,
                  color: "#FA6868",
                }}>
                ⚠️ You are about to delete{" "}
                {deleteAllStatus === "ALL"
                  ? `all ${designs.length} designs`
                  : `${designs.filter((d) => d.status === deleteAllStatus).length} ${STATUS_BADGES[deleteAllStatus]?.label} designs`}
              </p>
            </div>
          )}
        </div>
      </BrutalModal>
    </div>
  );
}
