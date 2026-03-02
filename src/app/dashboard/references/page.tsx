"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { BrutalModal } from "@/components/brutal/modal";
import { useToast } from "@/components/brutal/toast";

interface StyleKit {
  id: string;
  primaryColor: string | null;
  secondaryColor: string | null;
  fontFamily: string | null;
  fontWeight: string | null;
  mood: string | null;
  style: string | null;
  keywords: string[];
  additionalNotes: string | null;
}

interface Reference {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string;
  createdAt: string;
  styleKit: StyleKit | null;
  _count: { concepts: number };
}

export default function ReferencesPage() {
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showUpload, setShowUpload] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [references, setReferences] = useState<Reference[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [runningId, setRunningId] = useState<string | null>(null);

  // StyleKit editing
  const [editingRef, setEditingRef] = useState<Reference | null>(null);
  const [styleForm, setStyleForm] = useState({
    primaryColor: "#FFFFFF",
    secondaryColor: "#000000",
    fontFamily: "Arial, sans-serif",
    fontWeight: "900",
    mood: "bold",
    style: "modern",
    keywords: "",
    additionalNotes: "",
  });
  const [savingStyle, setSavingStyle] = useState(false);

  // Load references list
  const fetchReferences = useCallback(async () => {
    try {
      const res = await fetch("/api/references");
      const data = await res.json();
      if (data.success) setReferences(data.data.references);
    } catch {
      addToast("Failed to load references", "error");
    } finally {
      setLoadingList(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchReferences();
  }, [fetchReferences]);

  // Reset form when modal closes
  const handleClose = () => {
    setShowUpload(false);
    setName("");
    setDescription("");
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Upload & process
  const handleUpload = async () => {
    if (!name.trim()) {
      addToast("Name is required", "error");
      return;
    }
    if (!file) {
      addToast("Please select an image file", "error");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      if (description.trim())
        formData.append("description", description.trim());
      formData.append("file", file);

      const res = await fetch("/api/references", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!data.success) throw new Error(data.error || "Upload failed");

      addToast(
        "Reference uploaded! Configure the StyleKit before running pipeline.",
        "success",
      );
      handleClose();
      fetchReferences();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  };

  // Open StyleKit editor
  const openStyleEditor = (ref: Reference) => {
    setEditingRef(ref);
    const sk = ref.styleKit;
    setStyleForm({
      primaryColor: sk?.primaryColor || "#FFFFFF",
      secondaryColor: sk?.secondaryColor || "#000000",
      fontFamily: sk?.fontFamily || "Arial, sans-serif",
      fontWeight: sk?.fontWeight || "900",
      mood: sk?.mood || "bold",
      style: sk?.style || "modern",
      keywords: (sk?.keywords || []).join(", "),
      additionalNotes: sk?.additionalNotes || "",
    });
  };

  // Save StyleKit
  const handleSaveStyle = async () => {
    if (!editingRef) return;
    setSavingStyle(true);
    try {
      const keywords = styleForm.keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);

      const res = await fetch(`/api/references/${editingRef.id}/style`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryColor: styleForm.primaryColor,
          secondaryColor: styleForm.secondaryColor,
          fontFamily: styleForm.fontFamily,
          fontWeight: styleForm.fontWeight,
          mood: styleForm.mood,
          style: styleForm.style,
          keywords,
          additionalNotes: styleForm.additionalNotes || undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast("StyleKit saved!", "success");
      setEditingRef(null);
      fetchReferences();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSavingStyle(false);
    }
  };

  // Run pipeline
  const handleRun = async (ref: Reference) => {
    // Check if StyleKit has keywords
    if (!ref.styleKit?.keywords?.length) {
      addToast(
        "Configure StyleKit keywords first before running pipeline.",
        "error",
      );
      openStyleEditor(ref);
      return;
    }

    setRunningId(ref.id);
    try {
      const res = await fetch(`/api/references/${ref.id}/run`, {
        method: "POST",
      });
      const data = await res.json();
      if (!data.success)
        throw new Error(data.error || "Failed to start pipeline");
      addToast(
        "Pipeline started! Check Inngest dashboard for progress.",
        "success",
      );
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Pipeline failed", "error");
    } finally {
      setRunningId(null);
    }
  };

  const hasStyleKit = (ref: Reference) => {
    return (
      ref.styleKit && ref.styleKit.keywords && ref.styleKit.keywords.length > 0
    );
  };

  return (
    <div>
      {/* Header */}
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
            References
          </h1>
          <p
            style={{
              color: "#666",
              marginTop: "0.25rem",
              fontSize: "0.875rem",
            }}>
            Upload reference images to start the pipeline
          </p>
        </div>
        <button
          className="brutal-btn brutal-btn-primary"
          onClick={() => setShowUpload(true)}>
          ➕ Upload Reference
        </button>
      </div>

      {/* Upload Dropzone */}
      <div
        className="brutal-card"
        style={{
          marginBottom: "1.5rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 180,
          border: "3px dashed var(--border)",
          cursor: "pointer",
          backgroundColor: "var(--bg-cream)",
        }}
        onClick={() => setShowUpload(true)}>
        <span style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>🖼️</span>
        <p
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            margin: "0.25rem 0",
          }}>
          Drop reference images here
        </p>
        <p style={{ fontSize: "0.8rem", color: "#666" }}>
          or click to browse • JPG, PNG up to 10MB
        </p>
      </div>

      {/* References List */}
      {loadingList ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ color: "#666" }}>Loading references…</p>
        </div>
      ) : references.length === 0 ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "3rem" }}>
          <span style={{ fontSize: "4rem" }}>📂</span>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              margin: "1rem 0 0.5rem",
            }}>
            No references yet
          </h3>
          <p
            style={{
              color: "#666",
              fontSize: "0.875rem",
              maxWidth: 400,
              margin: "0 auto",
            }}>
            Upload your first reference image to start generating concepts,
            designs, and mockups automatically.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "1rem",
          }}>
          {references.map((ref) => (
            <div
              key={ref.id}
              className="brutal-card"
              style={{ padding: 0, overflow: "hidden" }}>
              <Image
                src={ref.imageUrl}
                alt={ref.name}
                width={400}
                height={180}
                style={{
                  width: "100%",
                  height: 180,
                  objectFit: "cover",
                  borderBottom: "3px solid var(--border)",
                }}
                unoptimized
              />
              <div style={{ padding: "1rem" }}>
                <h3
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 700,
                    margin: "0 0 0.25rem",
                    fontSize: "1rem",
                  }}>
                  {ref.name}
                </h3>
                {ref.description && (
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "#666",
                      margin: "0 0 0.5rem",
                    }}>
                    {ref.description}
                  </p>
                )}

                {/* StyleKit Status */}
                <div style={{ marginBottom: "0.75rem" }}>
                  {hasStyleKit(ref) ? (
                    <div
                      style={{
                        display: "flex",
                        gap: "0.25rem",
                        flexWrap: "wrap",
                      }}>
                      <span
                        className="brutal-badge brutal-badge-success"
                        style={{ fontSize: "0.6rem" }}>
                        ✅ StyleKit Ready
                      </span>
                      <span
                        className="brutal-badge"
                        style={{ fontSize: "0.6rem" }}>
                        {ref.styleKit!.mood || "—"} •{" "}
                        {ref.styleKit!.style || "—"}
                      </span>
                      <span
                        className="brutal-badge"
                        style={{ fontSize: "0.6rem" }}>
                        {ref.styleKit!.keywords.length} keywords
                      </span>
                    </div>
                  ) : (
                    <span
                      className="brutal-badge brutal-badge-warning"
                      style={{ fontSize: "0.6rem" }}>
                      ⚠️ StyleKit needs keywords
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}>
                  <span
                    className="brutal-badge brutal-badge-secondary"
                    style={{ fontSize: "0.65rem" }}>
                    {ref._count.concepts} concepts
                  </span>
                  <div style={{ display: "flex", gap: "0.25rem" }}>
                    <button
                      className="brutal-btn brutal-btn-outline"
                      style={{
                        padding: "0.4rem 0.625rem",
                        fontSize: "0.75rem",
                      }}
                      onClick={() => openStyleEditor(ref)}>
                      ⚙️ Style
                    </button>
                    <button
                      className="brutal-btn brutal-btn-primary"
                      style={{
                        padding: "0.4rem 0.625rem",
                        fontSize: "0.75rem",
                      }}
                      onClick={() => handleRun(ref)}
                      disabled={runningId === ref.id}>
                      {runningId === ref.id ? "Starting…" : "▶ Run"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <BrutalModal
        isOpen={showUpload}
        onClose={handleClose}
        title="Upload Reference"
        actions={
          <>
            <button
              className="brutal-btn brutal-btn-outline"
              onClick={handleClose}
              disabled={uploading}>
              Cancel
            </button>
            <button
              className="brutal-btn brutal-btn-primary"
              onClick={handleUpload}
              disabled={uploading}>
              {uploading ? "Uploading…" : "Upload & Process"}
            </button>
          </>
        }>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                marginBottom: "0.5rem",
                fontFamily: "var(--font-display)",
                fontSize: "0.875rem",
              }}>
              Name *
            </label>
            <input
              className="brutal-input"
              placeholder="My reference design"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                marginBottom: "0.5rem",
                fontFamily: "var(--font-display)",
                fontSize: "0.875rem",
              }}>
              Description
            </label>
            <textarea
              className="brutal-input"
              placeholder="Optional description…"
              rows={3}
              style={{ resize: "vertical" }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                marginBottom: "0.5rem",
                fontFamily: "var(--font-display)",
                fontSize: "0.875rem",
              }}>
              Image *
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="brutal-input"
              style={{ padding: "0.5rem" }}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file && (
              <p
                style={{
                  fontSize: "0.75rem",
                  color: "#666",
                  marginTop: "0.25rem",
                }}>
                Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)}{" "}
                MB)
              </p>
            )}
          </div>
        </div>
      </BrutalModal>

      {/* StyleKit Editor Modal */}
      <BrutalModal
        isOpen={!!editingRef}
        onClose={() => setEditingRef(null)}
        title={`StyleKit — ${editingRef?.name || ""}`}
        actions={
          <>
            <button
              className="brutal-btn brutal-btn-outline"
              onClick={() => setEditingRef(null)}
              disabled={savingStyle}>
              Cancel
            </button>
            <button
              className="brutal-btn brutal-btn-primary"
              onClick={handleSaveStyle}
              disabled={savingStyle}>
              {savingStyle ? "Saving…" : "💾 Save StyleKit"}
            </button>
          </>
        }>
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <p
            style={{
              fontSize: "0.8rem",
              color: "#666",
              margin: "0 0 0.25rem",
            }}>
            Configure style parameters before running the pipeline. Keywords are
            required.
          </p>

          <div>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                marginBottom: "0.25rem",
                fontFamily: "var(--font-display)",
                fontSize: "0.8rem",
              }}>
              Keywords *{" "}
              <span style={{ fontWeight: 400, color: "#888" }}>
                (comma separated)
              </span>
            </label>
            <input
              className="brutal-input"
              placeholder="motivational, gym, fitness, hustle"
              value={styleForm.keywords}
              onChange={(e) =>
                setStyleForm({ ...styleForm, keywords: e.target.value })
              }
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.75rem",
            }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.8rem",
                }}>
                Mood
              </label>
              <select
                className="brutal-input"
                value={styleForm.mood}
                onChange={(e) =>
                  setStyleForm({ ...styleForm, mood: e.target.value })
                }>
                <option value="bold">Bold</option>
                <option value="chill">Chill</option>
                <option value="funny">Funny</option>
                <option value="dark">Dark</option>
                <option value="sarcastic">Sarcastic</option>
                <option value="inspirational">Inspirational</option>
                <option value="vintage">Vintage</option>
                <option value="minimal">Minimal</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.8rem",
                }}>
                Style
              </label>
              <select
                className="brutal-input"
                value={styleForm.style}
                onChange={(e) =>
                  setStyleForm({ ...styleForm, style: e.target.value })
                }>
                <option value="modern">Modern</option>
                <option value="retro">Retro</option>
                <option value="grunge">Grunge</option>
                <option value="clean">Clean</option>
                <option value="hand-drawn">Hand-drawn</option>
                <option value="typography">Typography</option>
                <option value="pop-art">Pop Art</option>
                <option value="streetwear">Streetwear</option>
              </select>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.75rem",
            }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.8rem",
                }}>
                Primary Color
              </label>
              <div
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "center",
                }}>
                <input
                  type="color"
                  value={styleForm.primaryColor}
                  onChange={(e) =>
                    setStyleForm({ ...styleForm, primaryColor: e.target.value })
                  }
                  style={{
                    width: 40,
                    height: 35,
                    border: "2px solid var(--border)",
                    borderRadius: 4,
                    cursor: "pointer",
                  }}
                />
                <input
                  className="brutal-input"
                  value={styleForm.primaryColor}
                  onChange={(e) =>
                    setStyleForm({ ...styleForm, primaryColor: e.target.value })
                  }
                  style={{ flex: 1 }}
                />
              </div>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.8rem",
                }}>
                Secondary Color
              </label>
              <div
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "center",
                }}>
                <input
                  type="color"
                  value={styleForm.secondaryColor}
                  onChange={(e) =>
                    setStyleForm({
                      ...styleForm,
                      secondaryColor: e.target.value,
                    })
                  }
                  style={{
                    width: 40,
                    height: 35,
                    border: "2px solid var(--border)",
                    borderRadius: 4,
                    cursor: "pointer",
                  }}
                />
                <input
                  className="brutal-input"
                  value={styleForm.secondaryColor}
                  onChange={(e) =>
                    setStyleForm({
                      ...styleForm,
                      secondaryColor: e.target.value,
                    })
                  }
                  style={{ flex: 1 }}
                />
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.75rem",
            }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.8rem",
                }}>
                Font Family
              </label>
              <select
                className="brutal-input"
                value={styleForm.fontFamily}
                onChange={(e) =>
                  setStyleForm({ ...styleForm, fontFamily: e.target.value })
                }>
                <option value="Arial, sans-serif">Arial</option>
                <option value="Impact, sans-serif">Impact</option>
                <option value="Georgia, serif">Georgia</option>
                <option value="Courier New, monospace">Courier New</option>
                <option value="Verdana, sans-serif">Verdana</option>
                <option value="Times New Roman, serif">Times New Roman</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.8rem",
                }}>
                Font Weight
              </label>
              <select
                className="brutal-input"
                value={styleForm.fontWeight}
                onChange={(e) =>
                  setStyleForm({ ...styleForm, fontWeight: e.target.value })
                }>
                <option value="400">Regular (400)</option>
                <option value="600">Semi-Bold (600)</option>
                <option value="700">Bold (700)</option>
                <option value="800">Extra Bold (800)</option>
                <option value="900">Black (900)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                marginBottom: "0.25rem",
                fontFamily: "var(--font-display)",
                fontSize: "0.8rem",
              }}>
              Additional Notes
            </label>
            <textarea
              className="brutal-input"
              placeholder="Any extra instructions…"
              rows={2}
              style={{ resize: "vertical" }}
              value={styleForm.additionalNotes}
              onChange={(e) =>
                setStyleForm({ ...styleForm, additionalNotes: e.target.value })
              }
            />
          </div>
        </div>
      </BrutalModal>
    </div>
  );
}
