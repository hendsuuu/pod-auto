"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: "📊" },
  { href: "/dashboard/references", label: "References", icon: "🖼️" },
  { href: "/dashboard/designs", label: "Designs", icon: "🎨" },
  { href: "/dashboard/mockups", label: "Mockups", icon: "👕" },
  { href: "/dashboard/drafts", label: "Drafts", icon: "📝" },
  { href: "/dashboard/publish", label: "Publish", icon: "🚀" },
  { href: "/dashboard/connections", label: "Connections", icon: "🔗" },
  { href: "/dashboard/settings", label: "Settings", icon: "⚙️" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="brutal-sidebar">
      {/* Logo */}
      <div style={{ padding: "0 1.5rem", marginBottom: "2rem" }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
        }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--brand)",
            border: "3px solid var(--border)",
            boxShadow: "3px 3px 0px var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "1.25rem",
            fontWeight: 900,
            color: "white",
          }}>
            P
          </div>
          <div>
            <h1 style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.1rem",
              fontWeight: 700,
              margin: 0,
              lineHeight: 1.2,
            }}>
              POD Auto
            </h1>
            <span style={{ fontSize: "0.65rem", color: "#888", textTransform: "uppercase", letterSpacing: "0.1em" }}>
              Automation
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link ${isActive ? "active" : ""}`}
            >
              <span style={{ fontSize: "1.1rem" }}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: "1rem 1.5rem", borderTop: "2px solid var(--border)" }}>
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="brutal-btn brutal-btn-outline"
            style={{ width: "100%", fontSize: "0.8rem" }}
          >
            🔒 Logout
          </button>
        </form>
      </div>
    </aside>
  );
}
