import { Suspense } from "react";
import type { Metadata } from "next";
import { Visualizer } from "@/components/visualizer/Visualizer";

export const metadata: Metadata = {
  title: "Visualizer",
  description: "Write JavaScript, Python, C/C++ or Java and step through every line with live diagrams of variables, frames and data structures.",
};

export default function VisualizePage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-4 h-[70vh] max-w-[1600px] animate-pulse rounded-2xl bg-card/50" />}>
      <Visualizer />
    </Suspense>
  );
}
