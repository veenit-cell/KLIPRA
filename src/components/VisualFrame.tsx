import React from 'react';
import type { FrameTheme } from '../data/klipraData';

const PHOTO_MAP: Record<FrameTheme, string> = {
  skincare: '/images/skincare.jpg',
  coffee: '/images/coffee.jpg',
  fitness: '/images/fitness.jpg',
  saas: '/images/desk.jpg',
  bakery: '/images/remake-original.jpg',
  unboxing: '/images/unboxing.jpg',
  fashion: '/images/skincare.jpg',
  desk: '/images/desk.jpg',
  wellness: '/images/fitness.jpg',
  tech: '/images/desk.jpg',
  matcha: '/images/remake-brand.jpg',
  studio: '/images/coffee.jpg',
};

const TINT_OVERLAY: Partial<Record<FrameTheme, string>> = {
  fashion: 'rgba(139, 92, 246, 0.28)',
  wellness: 'rgba(16, 185, 129, 0.22)',
  saas: 'rgba(46, 139, 255, 0.26)',
  tech: 'rgba(99, 102, 241, 0.28)',
  studio: 'rgba(46, 139, 255, 0.16)',
};

interface VisualFrameProps {
  theme: FrameTheme;
  className?: string;
  children?: React.ReactNode;
  alt?: string;
}

export const VisualFrame: React.FC<VisualFrameProps> = ({
  theme,
  className = '',
  children,
  alt = 'Viral short-form video frame',
}) => {
  const src = PHOTO_MAP[theme];
  const tint = TINT_OVERLAY[theme];

  return (
    <div className={`relative overflow-hidden bg-[#0b0e15] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
      />
      {tint && (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-color"
          style={{ backgroundColor: tint }}
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
      {children}
    </div>
  );
};
