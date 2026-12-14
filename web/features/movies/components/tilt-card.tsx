"use client";

import { useRef } from "react";
import { cn } from "@/shared/lib/utils";

// Leans toward the mouse in 3D (up to ~10°) with a crimson glow; flat again when the mouse leaves.
// Touch screens just get the plain card.
export function TiltCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: React.PointerEvent) {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(800px) rotateX(${-y * 10}deg) rotateY(${x * 12}deg) translateZ(6px)`;
  }

  function reset() {
    if (ref.current) ref.current.style.transform = "";
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      className={cn("transition-[transform,box-shadow] duration-200 ease-out will-change-transform hover:shadow-[0_0_36px_-6px_rgb(225_29_72/0.6)]", className)}
    >
      {children}
    </div>
  );
}
