"use client";

import React from "react";

export default function SettingsPage() {
  return (
    <div>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "1.75rem", fontWeight: 700, margin: 0 }}>
          Settings
        </h1>
        <p style={{ color: "#666", marginTop: "0.25rem", fontSize: "0.875rem" }}>
          Configure system preferences and defaults
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Default Pricing */}
        <div className="brutal-card">
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", fontWeight: 700, marginTop: 0, marginBottom: "1rem" }}>
            💰 Default Pricing
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {[
              { product: "T-Shirt", price: "24.99" },
              { product: "Hoodie", price: "44.99" },
              { product: "Crewneck", price: "39.99" },
              { product: "Sticker", price: "4.99" },
              { product: "Mug", price: "16.99" },
              { product: "Tote Bag", price: "19.99" },
            ].map((item) => (
              <div key={item.product} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <label style={{ fontWeight: 600, fontFamily: "var(--font-display)", fontSize: "0.85rem" }}>
                  {item.product}
                </label>
                <input
                  className="brutal-input"
                  defaultValue={item.price}
                  style={{ width: 100, textAlign: "right" }}
                />
              </div>
            ))}
          </div>
          <button className="brutal-btn brutal-btn-primary" style={{ width: "100%", marginTop: "1rem" }}>
            Save Pricing
          </button>
        </div>

        {/* Design Defaults */}
        <div className="brutal-card">
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", fontWeight: 700, marginTop: 0, marginBottom: "1rem" }}>
            🎨 Design Defaults
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div>
              <label style={{ display: "block", fontWeight: 600, marginBottom: "0.375rem", fontFamily: "var(--font-display)", fontSize: "0.8rem" }}>
                Default Font Family
              </label>
              <input className="brutal-input" defaultValue="Arial, sans-serif" />
            </div>
            <div>
              <label style={{ display: "block", fontWeight: 600, marginBottom: "0.375rem", fontFamily: "var(--font-display)", fontSize: "0.8rem" }}>
                Default Layout Preset
              </label>
              <select className="brutal-input">
                <option>Text Top + Mascot Center</option>
                <option>Mascot Center + Text Bottom</option>
                <option>Badge Circle</option>
                <option>Minimal Typography</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontWeight: 600, marginBottom: "0.375rem", fontFamily: "var(--font-display)", fontSize: "0.8rem" }}>
                Concepts per Reference
              </label>
              <input className="brutal-input" type="number" defaultValue="40" min="10" max="80" />
            </div>
          </div>
          <button className="brutal-btn brutal-btn-primary" style={{ width: "100%", marginTop: "1rem" }}>
            Save Design Settings
          </button>
        </div>

        {/* Storage Info */}
        <div className="brutal-card">
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", fontWeight: 700, marginTop: 0, marginBottom: "1rem" }}>
            ☁️ Storage (R2)
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem", backgroundColor: "var(--bg-cream)", borderRadius: "var(--radius-sm)", border: "2px solid var(--border)" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Bucket</span>
              <span style={{ fontSize: "0.85rem", color: "#666" }}>pod-automation</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem", backgroundColor: "var(--bg-cream)", borderRadius: "var(--radius-sm)", border: "2px solid var(--border)" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Status</span>
              <span className="brutal-badge brutal-badge-success">Connected</span>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="brutal-card" style={{ borderColor: "#E53E3E" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", fontWeight: 700, marginTop: 0, marginBottom: "1rem", color: "#E53E3E" }}>
            ⚠️ Danger Zone
          </h2>
          <p style={{ fontSize: "0.85rem", color: "#666", marginBottom: "1rem" }}>
            Clean up rejected assets and unused resources.
          </p>
          <button className="brutal-btn brutal-btn-danger" style={{ width: "100%" }}>
            🗑️ Clean Rejected Assets
          </button>
        </div>
      </div>
    </div>
  );
}
