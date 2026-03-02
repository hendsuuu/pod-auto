"use client";

import React, { ReactNode } from "react";
import { Sidebar } from "@/components/ui/sidebar";
import { Topbar } from "@/components/ui/topbar";
import { ToastProvider } from "@/components/brutal/toast";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <div style={{ display: "flex", minHeight: "100vh" }}>
        <Sidebar />
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <Topbar />
          <main style={{ flex: 1, padding: "1.5rem", overflow: "auto" }}>
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
