"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (data.success) {
        router.push("/dashboard");
      } else {
        setError(data.error || "Invalid password");
      }
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "var(--bg-cream)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.5rem",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
        }}
      >
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "var(--radius-md)",
              backgroundColor: "var(--brand)",
              border: "4px solid var(--border)",
              boxShadow: "4px 4px 0px var(--border)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "2rem",
              fontWeight: 900,
              color: "white",
              marginBottom: "1rem",
            }}
          >
            P
          </div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "2rem",
              fontWeight: 700,
              margin: "0 0 0.25rem",
            }}
          >
            POD Automation
          </h1>
          <p style={{ color: "#666", fontSize: "0.875rem" }}>
            Enter your admin password to continue
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          <div className="brutal-card" style={{ padding: "2rem" }}>
            <div style={{ marginBottom: "1.25rem" }}>
              <label
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "0.5rem",
                  fontFamily: "var(--font-display)",
                  fontSize: "0.875rem",
                }}
              >
                🔑 Password
              </label>
              <input
                type="password"
                className="brutal-input"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
              />
            </div>

            {error && (
              <div
                style={{
                  padding: "0.75rem",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: "#FED7D7",
                  border: "2px solid #E53E3E",
                  color: "#9B2C2C",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  marginBottom: "1rem",
                }}
              >
                ❌ {error}
              </div>
            )}

            <button
              type="submit"
              className="brutal-btn brutal-btn-primary"
              style={{ width: "100%", padding: "0.875rem" }}
              disabled={loading || !password}
            >
              {loading ? "⏳ Authenticating..." : "🚀 Enter Dashboard"}
            </button>
          </div>
        </form>

        <p
          style={{
            textAlign: "center",
            fontSize: "0.75rem",
            color: "#999",
            marginTop: "1.5rem",
          }}
        >
          Personal POD Automation System • v1.0
        </p>
      </div>
    </div>
  );
}
