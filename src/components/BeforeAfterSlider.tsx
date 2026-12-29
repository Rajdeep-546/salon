"use client";

import { useState, useRef } from "react";
import { MoveHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  alt: string;
}

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  alt,
}: BeforeAfterSliderProps) {
  const [pos, setPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(4, Math.min(96, pct)));
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-[4/3] overflow-hidden select-none bg-[#E9E3D9] cursor-ew-resize group"
      onPointerDown={(e) => {
        dragging.current = true;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return;
        updateFromClientX(e.clientX);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      role="slider"
      aria-label={`Before and after comparison: ${alt}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pos)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") setPos((p) => Math.max(4, p - 4));
        if (e.key === "ArrowRight") setPos((p) => Math.min(96, p + 4));
      }}
    >
      {/* After image (base) */}
      <img
        src={afterSrc}
        alt={`${alt} — After`}
        className="w-full h-full object-cover pointer-events-none"
        draggable={false}
      />

      {/* Before image (clipped) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        <img
          src={beforeSrc}
          alt={`${alt} — Before`}
          className="w-full h-full object-cover"
          draggable={false}
        />
      </div>

      {/* Labels */}
      <span className="absolute top-4 left-4 bg-[#171613]/80 backdrop-blur-sm text-[#F8F6F1] text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 pointer-events-none">
        Before
      </span>
      <span className="absolute top-4 right-4 bg-[#F8F6F1]/90 backdrop-blur-sm text-[#171613] text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 pointer-events-none">
        After
      </span>

      {/* Divider handle */}
      <div
        className="absolute top-0 bottom-0 w-px bg-[#F8F6F1]/90 pointer-events-none"
        style={{ left: `${pos}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 bg-[#171613] text-[#F8F6F1] border border-[#A48A63] flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
          <MoveHorizontal className="w-4 h-4 text-[#A48A63]" />
        </div>
      </div>
    </div>
  );
}
