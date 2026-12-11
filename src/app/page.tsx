import React, { Suspense } from "react";
import { BuildOpsProvider } from "@/context/BuildOpsContext";
import { BuildOpsShell } from "@/components/BuildOpsShell";

export default function HomePage() {
  return (
    <BuildOpsProvider>
      <Suspense
        fallback={
          <div
            suppressHydrationWarning
            className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500"
          >
            Loading BuildOps 3D Digital Twin...
          </div>
        }
      >
        <BuildOpsShell />
      </Suspense>
    </BuildOpsProvider>
  );
}
