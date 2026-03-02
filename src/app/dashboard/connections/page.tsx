"use client";

import React, { useState } from "react";

export default function ConnectionsPage() {
  const [printifyKey, setPrintifyKey] = useState("");
  const [printifyShopId, setPrintifyShopId] = useState("");

  return (
    <div>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "1.75rem", fontWeight: 700, margin: 0 }}>
          Connections
        </h1>
        <p style={{ color: "#666", marginTop: "0.25rem", fontSize: "0.875rem" }}>
          Connect your Etsy shop and Printify account
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Etsy Connection */}
        <div className="brutal-card">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: "var(--radius-sm)",
              backgroundColor: "#F1641E",
              border: "3px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontWeight: 900,
              fontSize: "1.25rem",
            }}>
              E
            </div>
            <div>
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", fontWeight: 700, margin: 0 }}>
                Etsy
              </h2>
              <span className="brutal-badge brutal-badge-danger">Not Connected</span>
            </div>
          </div>

          <p style={{ fontSize: "0.875rem", color: "#666", marginBottom: "1rem" }}>
            Connect your Etsy shop using OAuth 2.0 to automatically create and manage listings.
          </p>

          <div style={{ padding: "1rem", backgroundColor: "var(--bg-cream)", borderRadius: "var(--radius-sm)", border: "2px solid var(--border)", marginBottom: "1rem" }}>
            <h4 style={{ fontFamily: "var(--font-display)", fontSize: "0.8rem", fontWeight: 700, margin: "0 0 0.5rem" }}>
              Required Scopes
            </h4>
            <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>
              {["listings_r", "listings_w", "listings_d", "shops_r", "shops_w"].map((scope) => (
                <span key={scope} className="brutal-badge" style={{ backgroundColor: "var(--white)", fontSize: "0.6rem" }}>
                  {scope}
                </span>
              ))}
            </div>
          </div>

          <a href="/api/connect/etsy/start" className="brutal-btn brutal-btn-primary" style={{ width: "100%", textAlign: "center" }}>
            🔗 Connect Etsy Shop
          </a>
        </div>

        {/* Printify Connection */}
        <div className="brutal-card">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: "var(--radius-sm)",
              backgroundColor: "#39B54A",
              border: "3px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontWeight: 900,
              fontSize: "1.25rem",
            }}>
              P
            </div>
            <div>
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", fontWeight: 700, margin: 0 }}>
                Printify
              </h2>
              <span className="brutal-badge brutal-badge-danger">Not Connected</span>
            </div>
          </div>

          <p style={{ fontSize: "0.875rem", color: "#666", marginBottom: "1rem" }}>
            Enter your Printify API key to create and manage products automatically.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div>
              <label style={{ display: "block", fontWeight: 600, marginBottom: "0.375rem", fontFamily: "var(--font-display)", fontSize: "0.8rem" }}>
                API Key
              </label>
              <input
                type="password"
                className="brutal-input"
                placeholder="Enter your Printify API key"
                value={printifyKey}
                onChange={(e) => setPrintifyKey(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: "block", fontWeight: 600, marginBottom: "0.375rem", fontFamily: "var(--font-display)", fontSize: "0.8rem" }}>
                Shop ID
              </label>
              <input
                className="brutal-input"
                placeholder="Enter your Printify shop ID"
                value={printifyShopId}
                onChange={(e) => setPrintifyShopId(e.target.value)}
              />
            </div>
            <button
              className="brutal-btn brutal-btn-success"
              style={{ width: "100%" }}
              disabled={!printifyKey || !printifyShopId}
            >
              ✅ Save & Connect
            </button>
          </div>
        </div>
      </div>

      {/* Connection Status Info */}
      <div className="brutal-card" style={{ marginTop: "1.5rem" }}>
        <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1rem", fontWeight: 700, marginTop: 0, marginBottom: "0.75rem" }}>
          🔐 Security Note
        </h3>
        <p style={{ fontSize: "0.875rem", color: "#666", margin: 0 }}>
          All API keys and OAuth tokens are encrypted at rest and never exposed in client-side code.
          Etsy tokens are automatically refreshed before expiry. You can disconnect at any time from this page.
        </p>
      </div>
    </div>
  );
}
