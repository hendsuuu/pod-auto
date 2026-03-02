"use client";

import React, { useState, useEffect, useCallback } from "react";

const RECENT_ACTIVITY = [
  {
    action: "System ready",
    detail: "Configure your connections to get started",
    time: "Now",
    icon: "✅",
  },
  {
    action: "Setup required",
    detail: "Add Etsy and Printify credentials",
    time: "",
    icon: "⚙️",
  },
  {
    action: "Upload references",
    detail: "Start by uploading reference images",
    time: "",
    icon: "🖼️",
  },
];

interface Stats {
  references: number;
  designs: number;
  mockups: number;
  published: number;
  drafts: number;
  pendingReview: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats");
      const data = await res.json();
      if (data.success) setStats(data.data);
    } catch {
      // silent fail
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const STATS = [
    {
      label: "References",
      value: stats?.references ?? "—",
      icon: "🖼️",
      color: "var(--brand)",
    },
    {
      label: "Designs",
      value: stats?.designs ?? "—",
      icon: "🎨",
      color: "var(--secondary)",
    },
    {
      label: "Mockups",
      value: stats?.mockups ?? "—",
      icon: "👕",
      color: "var(--accent-1)",
    },
    {
      label: "Published",
      value: stats?.published ?? "—",
      icon: "🚀",
      color: "var(--accent-2)",
    },
  ];
  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "2rem",
            fontWeight: 700,
            margin: 0,
          }}>
          Dashboard
        </h1>
        <p
          style={{
            color: "#666",
            marginTop: "0.25rem",
            fontFamily: "var(--font-body)",
          }}>
          Your POD automation command center
        </p>
      </div>

      {/* Stats Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
          gap: "1rem",
          marginBottom: "2rem",
        }}>
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="brutal-card"
            style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "var(--radius-sm)",
                backgroundColor: stat.color,
                border: "3px solid var(--border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.5rem",
                flexShrink: 0,
              }}>
              {stat.icon}
            </div>
            <div>
              <div
                style={{
                  fontSize: "1.75rem",
                  fontWeight: 700,
                  fontFamily: "var(--font-display)",
                  lineHeight: 1,
                }}>
                {stat.value}
              </div>
              <div
                style={{
                  fontSize: "0.8rem",
                  color: "#666",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}>
                {stat.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions + Recent Activity */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.5rem",
        }}>
        {/* Quick Actions */}
        <div className="brutal-card">
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.1rem",
              fontWeight: 700,
              marginTop: 0,
              marginBottom: "1rem",
            }}>
            ⚡ Quick Actions
          </h2>
          <div
            style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <a
              href="/dashboard/references"
              className="brutal-btn brutal-btn-primary"
              style={{ textAlign: "center" }}>
              🖼️ Upload Reference
            </a>
            <a
              href="/dashboard/connections"
              className="brutal-btn brutal-btn-secondary"
              style={{ textAlign: "center" }}>
              🔗 Configure Connections
            </a>
            <a
              href="/dashboard/mockups"
              className="brutal-btn brutal-btn-accent"
              style={{ textAlign: "center" }}>
              👕 Manage Templates
            </a>
            <a
              href="/dashboard/designs"
              className="brutal-btn brutal-btn-outline"
              style={{ textAlign: "center" }}>
              🎨 Review Designs
            </a>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="brutal-card">
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.1rem",
              fontWeight: 700,
              marginTop: 0,
              marginBottom: "1rem",
            }}>
            📋 Getting Started
          </h2>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}>
            {RECENT_ACTIVITY.map((item, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.75rem",
                  padding: "0.75rem",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: "var(--bg-cream)",
                  border: "2px solid var(--border)",
                }}>
                <span style={{ fontSize: "1.25rem" }}>{item.icon}</span>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontFamily: "var(--font-display)",
                      fontSize: "0.875rem",
                    }}>
                    {item.action}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#666" }}>
                    {item.detail}
                  </div>
                </div>
                {item.time && (
                  <span
                    style={{
                      fontSize: "0.7rem",
                      color: "#999",
                      whiteSpace: "nowrap",
                    }}>
                    {item.time}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pipeline Status */}
      <div className="brutal-card" style={{ marginTop: "1.5rem" }}>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.1rem",
            fontWeight: 700,
            marginTop: 0,
            marginBottom: "1rem",
          }}>
          🔄 Pipeline Overview
        </h2>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            flexWrap: "wrap",
          }}>
          {[
            "Reference Intake",
            "Concept Gen",
            "Design Compose",
            "Mockup Render",
            "Listing Build",
            "Publish",
          ].map((step, i) => (
            <React.Fragment key={step}>
              <div
                style={{
                  padding: "0.625rem 1rem",
                  borderRadius: "var(--radius-sm)",
                  border: "2px solid var(--border)",
                  backgroundColor: "var(--white)",
                  fontFamily: "var(--font-display)",
                  fontWeight: 600,
                  fontSize: "0.75rem",
                  textAlign: "center",
                  minWidth: 100,
                }}>
                {step}
              </div>
              {i < 5 && (
                <span
                  style={{
                    fontWeight: 700,
                    color: "var(--brand)",
                    fontSize: "1.25rem",
                  }}>
                  →
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
