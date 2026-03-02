"use client";

import React, { ReactNode } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}

export function BrutalModal({ isOpen, onClose, title, children, actions }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="brutal-modal-overlay" onClick={onClose}>
      <div className="brutal-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "1.5rem",
              cursor: "pointer",
              lineHeight: 1,
              color: "var(--text)",
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ marginBottom: actions ? "1.5rem" : 0 }}>{children}</div>
        {actions && (
          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
