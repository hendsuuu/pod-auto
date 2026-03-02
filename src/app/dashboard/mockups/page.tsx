"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { BrutalModal } from "@/components/brutal/modal";
import { useToast } from "@/components/brutal/toast";

/* ── Types ──────────────────────────────────────────── */

interface MockupTemplate {
  id: string;
  name: string;
  productType: string;
  colorKey: string;
  baseImageUrl: string;
  r2Key: string;
  isActive: boolean;
  configJson: Record<string, Record<string, number>>;
  createdAt: string;
}

interface MockupAsset {
  id: string;
  url: string;
  type: string;
  metadata: { productType?: string; colorKey?: string } | null;
  designId: string | null;
  design?: { id: string; name: string; productType: string } | null;
  createdAt: string;
}

const PRODUCT_TYPES = [
  { key: "ALL", label: "All Products", icon: "📦" },
  { key: "TSHIRT", label: "T-Shirts", icon: "👕" },
  { key: "HOODIE", label: "Hoodies", icon: "🧥" },
  { key: "CREWNECK", label: "Crewnecks", icon: "👔" },
  { key: "STICKER", label: "Stickers", icon: "🏷️" },
  { key: "MUG", label: "Mugs", icon: "☕" },
  { key: "TOTE_BAG", label: "Tote Bags", icon: "👜" },
];

const PRODUCT_OPTIONS = PRODUCT_TYPES.filter((p) => p.key !== "ALL");

const PRODUCT_ICONS: Record<string, string> = Object.fromEntries(
  PRODUCT_TYPES.map((p) => [p.key, p.icon]),
);

/* ── Default values for new template form ───────────── */

const EMPTY_FORM = {
  name: "",
  productType: "TSHIRT",
  colorKey: "",
  baseImageUrl: "",
  r2Key: "",
  configJson: {
    output: { width: 3000, height: 3000, format: "jpg" as const, quality: 90 },
    printArea: { x: 1000, y: 950, w: 1000, h: 1200 },
    scaleMode: "contain" as const,
    anchor: "center" as const,
    realism: { shadowOpacity: 0.15, shadowBlur: 12, noise: 0.02 },
  },
};

/* ── Page Component ─────────────────────────────────── */

export default function MockupsPage() {
  const { addToast } = useToast();
  const [selectedProduct, setSelectedProduct] = useState("ALL");
  const [templates, setTemplates] = useState<MockupTemplate[]>([]);
  const [mockups, setMockups] = useState<MockupAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals
  const [previewMockup, setPreviewMockup] = useState<MockupAsset | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<MockupTemplate | null>(
    null,
  );
  const [editTemplate, setEditTemplate] = useState<MockupTemplate | null>(null);
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  /* ── Data fetching ──────────────────────────────── */

  const fetchData = useCallback(async () => {
    try {
      const [templatesRes, designsRes] = await Promise.all([
        fetch("/api/mockups/templates?active=false"),
        fetch("/api/designs?limit=100&status=APPROVED"),
      ]);
      const templatesData = await templatesRes.json();
      const designsData = await designsRes.json();

      if (templatesData.success) {
        const t = templatesData.data.templates || templatesData.data || [];
        setTemplates(Array.isArray(t) ? t : []);
      }

      if (designsData.success && designsData.data.designs) {
        const allMockups: MockupAsset[] = [];
        for (const design of designsData.data.designs) {
          if (design.assets) {
            for (const asset of design.assets) {
              if (asset.type === "MOCKUP") {
                allMockups.push({ ...asset, design });
              }
            }
          }
        }
        setMockups(allMockups);
      }
    } catch {
      addToast("Failed to load data", "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ── Template CRUD handlers ─────────────────────── */

  const handleCreateTemplate = async () => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/mockups/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast("Template created!", "success");
      setShowCreateTemplate(false);
      setFormData(EMPTY_FORM);
      fetchData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Create failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateTemplate = async () => {
    if (!editTemplate) return;
    setActionLoading(true);
    try {
      const payload: Record<string, unknown> = {};
      if (formData.name !== editTemplate.name) payload.name = formData.name;
      if (formData.baseImageUrl !== editTemplate.baseImageUrl)
        payload.baseImageUrl = formData.baseImageUrl;
      payload.isActive = editTemplate.isActive;
      payload.configJson = formData.configJson;

      const res = await fetch(`/api/mockups/templates/${editTemplate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast("Template updated!", "success");
      setEditTemplate(null);
      fetchData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Update failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleActive = async (template: MockupTemplate) => {
    try {
      const res = await fetch(`/api/mockups/templates/${template.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !template.isActive }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast(
        `Template ${!template.isActive ? "activated" : "deactivated"}`,
        "success",
      );
      fetchData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Toggle failed", "error");
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (
      !window.confirm(
        "Delete this template? All rendered mockups for this template will also be removed.",
      )
    )
      return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/mockups/templates/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast(
        `Template deleted (${data.data.assetsRemoved} mockup assets removed)`,
        "success",
      );
      setEditTemplate(null);
      setPreviewTemplate(null);
      fetchData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteMockup = async (id: string) => {
    if (!window.confirm("Delete this mockup?")) return;
    try {
      const res = await fetch(`/api/mockups/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      addToast("Mockup deleted", "success");
      setPreviewMockup(null);
      fetchData();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  const openEditTemplate = (template: MockupTemplate) => {
    setFormData({
      name: template.name,
      productType: template.productType,
      colorKey: template.colorKey,
      baseImageUrl: template.baseImageUrl,
      r2Key: template.r2Key,
      configJson:
        template.configJson as unknown as (typeof EMPTY_FORM)["configJson"],
    });
    setEditTemplate(template);
  };

  /* ── Filtering ──────────────────────────────────── */

  const filteredTemplates =
    selectedProduct === "ALL"
      ? templates
      : templates.filter((t) => t.productType === selectedProduct);

  const filteredMockups =
    selectedProduct === "ALL"
      ? mockups
      : mockups.filter((m) => m.metadata?.productType === selectedProduct);

  /* ── Template Form Component ────────────────────── */

  const TemplateForm = ({ isEdit }: { isEdit: boolean }) => (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0.75rem",
        }}>
        <div>
          <label
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              display: "block",
              marginBottom: "0.25rem",
            }}>
            Name
          </label>
          <input
            className="brutal-input"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="T-Shirt White"
            style={{ width: "100%", fontSize: "0.85rem" }}
          />
        </div>
        <div>
          <label
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              display: "block",
              marginBottom: "0.25rem",
            }}>
            Color Key
          </label>
          <input
            className="brutal-input"
            value={formData.colorKey}
            onChange={(e) =>
              setFormData({ ...formData, colorKey: e.target.value })
            }
            placeholder="white"
            style={{ width: "100%", fontSize: "0.85rem" }}
            disabled={isEdit}
          />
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
              fontSize: "0.75rem",
              fontWeight: 700,
              display: "block",
              marginBottom: "0.25rem",
            }}>
            Product Type
          </label>
          <select
            className="brutal-input"
            value={formData.productType}
            onChange={(e) =>
              setFormData({ ...formData, productType: e.target.value })
            }
            style={{ width: "100%", fontSize: "0.85rem" }}
            disabled={isEdit}>
            {PRODUCT_OPTIONS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.icon} {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              display: "block",
              marginBottom: "0.25rem",
            }}>
            R2 Key
          </label>
          <input
            className="brutal-input"
            value={formData.r2Key}
            onChange={(e) =>
              setFormData({ ...formData, r2Key: e.target.value })
            }
            placeholder="templates/tshirt-white.jpg"
            style={{ width: "100%", fontSize: "0.85rem" }}
          />
        </div>
      </div>
      <div>
        <label
          style={{
            fontSize: "0.75rem",
            fontWeight: 700,
            display: "block",
            marginBottom: "0.25rem",
          }}>
          Base Image URL
        </label>
        <input
          className="brutal-input"
          value={formData.baseImageUrl}
          onChange={(e) =>
            setFormData({ ...formData, baseImageUrl: e.target.value })
          }
          placeholder="https://..."
          style={{ width: "100%", fontSize: "0.85rem" }}
        />
      </div>

      {/* Print Area Config */}
      <div
        style={{
          border: "2px solid var(--border)",
          borderRadius: 8,
          padding: "0.75rem",
        }}>
        <h5
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "0.8rem",
            margin: "0 0 0.5rem",
          }}>
          🎯 Print Area
        </h5>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr 1fr",
            gap: "0.5rem",
          }}>
          {(["x", "y", "w", "h"] as const).map((key) => (
            <div key={key}>
              <label style={{ fontSize: "0.65rem", fontWeight: 700 }}>
                {key.toUpperCase()}
              </label>
              <input
                className="brutal-input"
                type="number"
                value={formData.configJson.printArea[key]}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    configJson: {
                      ...formData.configJson,
                      printArea: {
                        ...formData.configJson.printArea,
                        [key]: parseInt(e.target.value) || 0,
                      },
                    },
                  })
                }
                style={{ width: "100%", fontSize: "0.8rem" }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Realism Config */}
      <div
        style={{
          border: "2px solid var(--border)",
          borderRadius: 8,
          padding: "0.75rem",
        }}>
        <h5
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "0.8rem",
            margin: "0 0 0.5rem",
          }}>
          ✨ Realism
        </h5>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: "0.5rem",
          }}>
          <div>
            <label style={{ fontSize: "0.65rem", fontWeight: 700 }}>
              Shadow Opacity
            </label>
            <input
              className="brutal-input"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={formData.configJson.realism.shadowOpacity}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  configJson: {
                    ...formData.configJson,
                    realism: {
                      ...formData.configJson.realism,
                      shadowOpacity: parseFloat(e.target.value) || 0,
                    },
                  },
                })
              }
              style={{ width: "100%", fontSize: "0.8rem" }}
            />
          </div>
          <div>
            <label style={{ fontSize: "0.65rem", fontWeight: 700 }}>
              Shadow Blur
            </label>
            <input
              className="brutal-input"
              type="number"
              value={formData.configJson.realism.shadowBlur}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  configJson: {
                    ...formData.configJson,
                    realism: {
                      ...formData.configJson.realism,
                      shadowBlur: parseInt(e.target.value) || 0,
                    },
                  },
                })
              }
              style={{ width: "100%", fontSize: "0.8rem" }}
            />
          </div>
          <div>
            <label style={{ fontSize: "0.65rem", fontWeight: 700 }}>
              Noise
            </label>
            <input
              className="brutal-input"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={formData.configJson.realism.noise}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  configJson: {
                    ...formData.configJson,
                    realism: {
                      ...formData.configJson.realism,
                      noise: parseFloat(e.target.value) || 0,
                    },
                  },
                })
              }
              style={{ width: "100%", fontSize: "0.8rem" }}
            />
          </div>
        </div>
      </div>

      {/* Preview current base image */}
      {formData.baseImageUrl && (
        <div style={{ textAlign: "center" }}>
          <Image
            src={formData.baseImageUrl}
            alt="Base image preview"
            width={200}
            height={200}
            style={{
              objectFit: "contain",
              borderRadius: 8,
              border: "2px solid var(--border)",
            }}
            unoptimized
          />
        </div>
      )}
    </div>
  );

  /* ── Render ─────────────────────────────────────── */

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
            Mockups & Templates
          </h1>
          <p
            style={{
              color: "#666",
              marginTop: "0.25rem",
              fontSize: "0.875rem",
            }}>
            Manage mockup templates, view and delete rendered mockups
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <span className="brutal-badge brutal-badge-secondary">
            {templates.length} templates • {mockups.length} mockups
          </span>
          <button
            className="brutal-btn brutal-btn-primary"
            style={{ fontSize: "0.75rem", padding: "0.5rem 0.75rem" }}
            onClick={() => {
              setFormData(EMPTY_FORM);
              setShowCreateTemplate(true);
            }}>
            ➕ Add Template
          </button>
        </div>
      </div>

      {/* Product Type Filter */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
        }}>
        {PRODUCT_TYPES.map((pt) => (
          <button
            key={pt.key}
            onClick={() => setSelectedProduct(pt.key)}
            className={`brutal-btn ${selectedProduct === pt.key ? "brutal-btn-secondary" : "brutal-btn-outline"}`}
            style={{ fontSize: "0.75rem", padding: "0.5rem 0.875rem" }}>
            {pt.icon} {pt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div
          className="brutal-card"
          style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ color: "#666" }}>Loading…</p>
        </div>
      ) : (
        <>
          {/* Templates Table */}
          <div className="brutal-card" style={{ marginBottom: "1.5rem" }}>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.1rem",
                fontWeight: 700,
                marginTop: 0,
                marginBottom: "1rem",
              }}>
              📐 Template Configuration
            </h2>
            {filteredTemplates.length === 0 ? (
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "#666",
                  textAlign: "center",
                  padding: "2rem",
                }}>
                No templates configured
                {selectedProduct !== "ALL" ? ` for ${selectedProduct}` : ""}.
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="brutal-table">
                  <thead>
                    <tr>
                      <th>Preview</th>
                      <th>Name</th>
                      <th>Product</th>
                      <th>Color</th>
                      <th>Print Area</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTemplates.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <Image
                            src={t.baseImageUrl}
                            alt={t.name}
                            width={60}
                            height={60}
                            style={{
                              objectFit: "cover",
                              borderRadius: 4,
                              border: "2px solid var(--border)",
                              cursor: "pointer",
                            }}
                            unoptimized
                            onClick={() => setPreviewTemplate(t)}
                          />
                        </td>
                        <td style={{ fontWeight: 700, fontSize: "0.85rem" }}>
                          {t.name}
                        </td>
                        <td>
                          <span style={{ fontSize: "0.8rem" }}>
                            {PRODUCT_ICONS[t.productType] || "📦"}{" "}
                            {t.productType}
                          </span>
                        </td>
                        <td>
                          <span
                            className="brutal-badge"
                            style={{ fontSize: "0.65rem" }}>
                            {t.colorKey}
                          </span>
                        </td>
                        <td style={{ fontSize: "0.75rem" }}>
                          {t.configJson?.printArea
                            ? `${t.configJson.printArea.w}×${t.configJson.printArea.h}`
                            : "—"}
                        </td>
                        <td>
                          <button
                            className={
                              t.isActive
                                ? "brutal-badge brutal-badge-success"
                                : "brutal-badge brutal-badge-danger"
                            }
                            style={{
                              fontSize: "0.6rem",
                              cursor: "pointer",
                              border: "none",
                            }}
                            onClick={() => handleToggleActive(t)}
                            title={
                              t.isActive
                                ? "Click to deactivate"
                                : "Click to activate"
                            }>
                            {t.isActive ? "Active" : "Inactive"}
                          </button>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "0.25rem" }}>
                            <button
                              className="brutal-btn brutal-btn-outline"
                              style={{
                                fontSize: "0.65rem",
                                padding: "0.25rem 0.5rem",
                              }}
                              onClick={() => openEditTemplate(t)}>
                              ✏️
                            </button>
                            <button
                              className="brutal-btn brutal-btn-outline"
                              style={{
                                fontSize: "0.65rem",
                                padding: "0.25rem 0.5rem",
                              }}
                              onClick={() => setPreviewTemplate(t)}>
                              👁️
                            </button>
                            <button
                              className="brutal-btn brutal-btn-danger"
                              style={{
                                fontSize: "0.65rem",
                                padding: "0.25rem 0.5rem",
                              }}
                              onClick={() => handleDeleteTemplate(t.id)}>
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Rendered Mockups Grid */}
          <div className="brutal-card">
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.1rem",
                fontWeight: 700,
                marginTop: 0,
                marginBottom: "1rem",
              }}>
              🖼️ Rendered Mockups ({filteredMockups.length})
            </h2>
            {filteredMockups.length === 0 ? (
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "#666",
                  textAlign: "center",
                  padding: "2rem",
                }}>
                No mockups rendered yet. Approve some designs to trigger mockup
                rendering.
              </p>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                  gap: "0.75rem",
                }}>
                {filteredMockups.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      border: "2px solid var(--border)",
                      borderRadius: "var(--radius-sm)",
                      overflow: "hidden",
                      cursor: "pointer",
                      position: "relative",
                      transition: "transform 0.15s",
                    }}
                    onClick={() => setPreviewMockup(m)}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.transform = "scale(1.03)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.transform = "scale(1)")
                    }>
                    {/* Delete button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteMockup(m.id);
                      }}
                      style={{
                        position: "absolute",
                        top: 6,
                        right: 6,
                        zIndex: 2,
                        background: "rgba(0,0,0,0.6)",
                        color: "#fff",
                        border: "none",
                        borderRadius: "50%",
                        width: 24,
                        height: 24,
                        fontSize: "0.7rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      title="Delete mockup">
                      ✕
                    </button>
                    <Image
                      src={m.url}
                      alt="Mockup"
                      width={200}
                      height={200}
                      style={{ width: "100%", height: 180, objectFit: "cover" }}
                      unoptimized
                    />
                    <div
                      style={{
                        padding: "0.5rem",
                        fontSize: "0.7rem",
                        color: "#666",
                      }}>
                      <div style={{ fontWeight: 700 }}>
                        {PRODUCT_ICONS[m.metadata?.productType || ""] || "📦"}{" "}
                        {m.metadata?.productType || "Unknown"}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginTop: "0.15rem",
                        }}>
                        <span>{m.metadata?.colorKey || ""}</span>
                        {m.design && (
                          <span
                            style={{
                              color: "#999",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              maxWidth: 100,
                            }}>
                            {m.design.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Mockup Preview Modal ────────────────────── */}
      <BrutalModal
        isOpen={!!previewMockup}
        onClose={() => setPreviewMockup(null)}
        title="🖼️ Mockup Preview"
        actions={
          previewMockup ? (
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                className="brutal-btn brutal-btn-danger"
                style={{ fontSize: "0.8rem" }}
                onClick={() => handleDeleteMockup(previewMockup.id)}>
                🗑️ Delete
              </button>
              <a
                href={previewMockup.url}
                target="_blank"
                rel="noopener noreferrer"
                className="brutal-btn brutal-btn-outline"
                style={{ fontSize: "0.8rem", textDecoration: "none" }}>
                🔗 Open Full Size
              </a>
              <button
                className="brutal-btn brutal-btn-outline"
                onClick={() => setPreviewMockup(null)}>
                Close
              </button>
            </div>
          ) : undefined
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
                  {PRODUCT_ICONS[previewMockup.metadata.productType]}{" "}
                  {previewMockup.metadata.productType}
                </span>
              )}
              {previewMockup.metadata?.colorKey && (
                <span className="brutal-badge" style={{ fontSize: "0.7rem" }}>
                  {previewMockup.metadata.colorKey}
                </span>
              )}
              {previewMockup.design && (
                <span
                  className="brutal-badge brutal-badge-accent"
                  style={{ fontSize: "0.7rem" }}>
                  Design: {previewMockup.design.name}
                </span>
              )}
            </div>
          </div>
        )}
      </BrutalModal>

      {/* ── Template Preview Modal ──────────────────── */}
      <BrutalModal
        isOpen={!!previewTemplate && !editTemplate}
        onClose={() => setPreviewTemplate(null)}
        title={`📐 ${previewTemplate?.name || "Template"}`}
        actions={
          previewTemplate ? (
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                className="brutal-btn brutal-btn-danger"
                style={{ fontSize: "0.8rem" }}
                onClick={() => handleDeleteTemplate(previewTemplate.id)}>
                🗑️ Delete
              </button>
              <button
                className="brutal-btn brutal-btn-secondary"
                style={{ fontSize: "0.8rem" }}
                onClick={() => openEditTemplate(previewTemplate)}>
                ✏️ Edit
              </button>
              <button
                className="brutal-btn brutal-btn-outline"
                onClick={() => setPreviewTemplate(null)}>
                Close
              </button>
            </div>
          ) : undefined
        }>
        {previewTemplate && (
          <div style={{ textAlign: "center" }}>
            <Image
              src={previewTemplate.baseImageUrl}
              alt={previewTemplate.name}
              width={600}
              height={600}
              style={{
                width: "100%",
                maxHeight: "60vh",
                objectFit: "contain",
                borderRadius: 8,
                border: "2px solid var(--border)",
                marginBottom: "1rem",
              }}
              unoptimized
            />
            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                justifyContent: "center",
                flexWrap: "wrap",
              }}>
              <span
                className="brutal-badge brutal-badge-secondary"
                style={{ fontSize: "0.7rem" }}>
                {PRODUCT_ICONS[previewTemplate.productType]}{" "}
                {previewTemplate.productType}
              </span>
              <span className="brutal-badge" style={{ fontSize: "0.7rem" }}>
                {previewTemplate.colorKey}
              </span>
              <span
                className={
                  previewTemplate.isActive
                    ? "brutal-badge brutal-badge-success"
                    : "brutal-badge brutal-badge-danger"
                }
                style={{ fontSize: "0.7rem" }}>
                {previewTemplate.isActive ? "Active" : "Inactive"}
              </span>
              {previewTemplate.configJson?.printArea && (
                <span className="brutal-badge" style={{ fontSize: "0.7rem" }}>
                  Print: {previewTemplate.configJson.printArea.w}×
                  {previewTemplate.configJson.printArea.h}
                </span>
              )}
            </div>
          </div>
        )}
      </BrutalModal>

      {/* ── Create Template Modal ───────────────────── */}
      <BrutalModal
        isOpen={showCreateTemplate}
        onClose={() => setShowCreateTemplate(false)}
        title="➕ Create Template"
        actions={
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              className="brutal-btn brutal-btn-outline"
              onClick={() => setShowCreateTemplate(false)}
              disabled={actionLoading}>
              Cancel
            </button>
            <button
              className="brutal-btn brutal-btn-primary"
              onClick={handleCreateTemplate}
              disabled={
                actionLoading ||
                !formData.name ||
                !formData.colorKey ||
                !formData.baseImageUrl ||
                !formData.r2Key
              }>
              {actionLoading ? "Creating…" : "Create"}
            </button>
          </div>
        }>
        <TemplateForm isEdit={false} />
      </BrutalModal>

      {/* ── Edit Template Modal ─────────────────────── */}
      <BrutalModal
        isOpen={!!editTemplate}
        onClose={() => setEditTemplate(null)}
        title={`✏️ Edit ${editTemplate?.name || ""}`}
        actions={
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              className="brutal-btn brutal-btn-danger"
              onClick={() =>
                editTemplate && handleDeleteTemplate(editTemplate.id)
              }
              disabled={actionLoading}
              style={{ fontSize: "0.8rem" }}>
              🗑️ Delete
            </button>
            <button
              className="brutal-btn brutal-btn-outline"
              onClick={() => setEditTemplate(null)}
              disabled={actionLoading}>
              Cancel
            </button>
            <button
              className="brutal-btn brutal-btn-primary"
              onClick={handleUpdateTemplate}
              disabled={actionLoading}>
              {actionLoading ? "Saving…" : "Save Changes"}
            </button>
          </div>
        }>
        <TemplateForm isEdit={true} />
      </BrutalModal>
    </div>
  );
}
