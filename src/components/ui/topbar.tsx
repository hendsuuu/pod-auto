"use client";

import React, { useState } from "react";
import { useToast } from "@/components/brutal/toast";

export function Topbar() {
  const [search, setSearch] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const { addToast } = useToast();

  const handleRunPipeline = async () => {
    setIsRunning(true);
    addToast("Pipeline started! Check references for progress.", "info");
    setTimeout(() => setIsRunning(false), 2000);
  };

  return (
    <header
      style={{
        height: 64,
        borderBottom: "3px solid var(--border)",
        backgroundColor: "var(--white)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 1.5rem",
        gap: "1rem",
      }}
    >
      {/* Search */}
      <div style={{ flex: 1, maxWidth: 500 }}>
        <div style={{ position: "relative" }}>
          <span style={{
            position: "absolute",
            left: "0.75rem",
            top: "50%",
            transform: "translateY(-50%)",
            fontSize: "1rem",
            opacity: 0.5,
          }}>
            🔍
          </span>
          <input
            type="text"
            placeholder="Search designs, references, drafts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="brutal-input"
            style={{ paddingLeft: "2.25rem" }}
          />
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <button
          onClick={handleRunPipeline}
          className={`brutal-btn ${isRunning ? "brutal-btn-outline" : "brutal-btn-primary"}`}
          disabled={isRunning}
        >
          {isRunning ? "⏳ Running..." : "▶️ Run Pipeline"}
        </button>
      </div>
    </header>
  );
}
