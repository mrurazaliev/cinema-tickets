"use client";

import { useEffect } from "react";

// opens the print dialog once the page is shown ("Save as PDF" there makes the PDF)
export function PrintButton({ label }: { label: string }) {
  useEffect(() => {
    const timer = setTimeout(() => window.print(), 400);
    return () => clearTimeout(timer);
  }, []);
  return (
    <button onClick={() => window.print()} className="rounded-md bg-[#e11d48] px-4 py-2 text-sm font-semibold text-white">
      {label}
    </button>
  );
}
