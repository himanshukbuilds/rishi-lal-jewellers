'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ZoomIn } from 'lucide-react';
import SafeImage from '@/components/common/SafeImage';

const LENS_SIZE_PERCENT = 36; // 36% width/height lens box (~2.75x zoom)
const ZOOM_SCALE_PERCENT = '275%';

export default function ProductImageZoom({
  src,
  alt,
  fallbackSrc = '/images/placeholder.jpg',
  children,
}) {
  const containerRef = useRef(null);
  const [isZooming, setIsZooming] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 50, y: 50 });
  const [resolvedSrc, setResolvedSrc] = useState(src || fallbackSrc);

  useEffect(() => {
    setResolvedSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  const updateCursorPosition = (clientX, clientY) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;

    setCursorPos({
      x: Math.max(0, Math.min(100, rawX)),
      y: Math.max(0, Math.min(100, rawY)),
    });
  };

  const handleMouseEnter = (e) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    setIsZooming(true);
    updateCursorPosition(e.clientX, e.clientY);
  };

  const handleMouseMove = (e) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      if (isZooming) setIsZooming(false);
      return;
    }
    if (!isZooming) setIsZooming(true);
    updateCursorPosition(e.clientX, e.clientY);
  };

  const handleMouseLeave = () => {
    setIsZooming(false);
  };

  // Clamp lens top/left so the lens box stays inside the main image bounds
  const halfLens = LENS_SIZE_PERCENT / 2;
  const lensLeft = Math.max(0, Math.min(100 - LENS_SIZE_PERCENT, cursorPos.x - halfLens));
  const lensTop = Math.max(0, Math.min(100 - LENS_SIZE_PERCENT, cursorPos.y - halfLens));

  return (
    <div className="relative">
      {/* Main Image Stage */}
      <div
        ref={containerRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`relative aspect-square rounded-sm overflow-hidden bg-white border border-gold-300/60 shadow-sm ${
          isZooming ? 'lg:cursor-crosshair' : 'lg:cursor-zoom-in'
        }`}
      >
        <SafeImage
          src={resolvedSrc}
          alt={alt}
          fill
          priority
          sizes="(max-width: 1024px) 96vw, 50vw"
          className="object-contain p-3 sm:p-4 transition-all duration-300 select-none"
          fallbackSrc={fallbackSrc}
          onError={() => {
            if (resolvedSrc !== fallbackSrc) {
              setResolvedSrc(fallbackSrc);
            }
          }}
        />

        {/* Overlay badges passed from parent (purity, imageType, etc.) */}
        {children}

        {/* Desktop Hover Lens Box */}
        {isZooming && (
          <div
            aria-hidden="true"
            className="hidden lg:block absolute pointer-events-none border border-[#C2AA6A] bg-[#C2AA6A]/20 shadow-[0_0_0_1px_rgba(255,255,255,0.5)] backdrop-blur-[0.5px] transition-opacity duration-150"
            style={{
              width: `${LENS_SIZE_PERCENT}%`,
              height: `${LENS_SIZE_PERCENT}%`,
              left: `${lensLeft}%`,
              top: `${lensTop}%`,
            }}
          />
        )}

        {/* Subtle Desktop Zoom Hint Caption */}
        <div
          className={`hidden lg:flex items-center gap-1.5 absolute bottom-3 right-3 px-2.5 py-1 rounded-sm bg-white/95 border border-[#E6DFD3] text-[10px] font-sans text-[#716D64] pointer-events-none transition-opacity duration-200 ${
            isZooming ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <ZoomIn className="w-3 h-3 text-[#B49A58]" />
          <span>Hover over image to zoom</span>
        </div>
      </div>

      {/* Side-by-Side Magnified Zoom Window (Desktop >= 1024px only) */}
      {isZooming && (
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-0 left-full ml-4 xl:ml-6 w-[440px] xl:w-[520px] h-[440px] xl:h-[520px] z-50 rounded-sm border border-gold-300 bg-white shadow-2xl overflow-hidden pointer-events-none"
        >
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `url("${resolvedSrc}")`,
              backgroundSize: ZOOM_SCALE_PERCENT,
              backgroundPosition: `${cursorPos.x}% ${cursorPos.y}%`,
              backgroundRepeat: 'no-repeat',
            }}
          />
          <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-sm bg-white/90 border border-[#E6DFD3] text-[10px] font-sans uppercase tracking-wider text-[#8B1E2D]">
            2.75x Detail View
          </div>
        </div>
      )}
    </div>
  );
}
