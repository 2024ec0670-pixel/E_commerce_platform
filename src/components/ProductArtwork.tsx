import { useState } from 'react';
import type { SvgMotif } from '../types/marketplace';

interface ProductArtworkProps {
  title: string;
  imageUrl?: string;
  svgMotif?: SvgMotif;
  className?: string;
}

export function ProductArtwork({
  title,
  imageUrl,
  svgMotif = 'tray',
  className = '',
}: ProductArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center bg-[#EFECE6] p-6 text-[#141413] ${className}`}
      role="img"
      aria-label={title}
    >
      <svg
        viewBox="0 0 240 180"
        className="h-full w-full max-w-[210px] text-[#141413]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {svgMotif === 'pickle' ? (
          <g stroke="currentColor" strokeWidth="1.5">
            <rect x="82" y="34" width="76" height="14" rx="2" fill="#E5E1D8" />
            <rect x="74" y="48" width="92" height="92" rx="10" fill="#FAF9F7" />
            <rect x="82" y="72" width="76" height="44" rx="2" fill="#F3ECE1" />
            <line x1="94" y1="90" x2="146" y2="90" />
            <line x1="102" y1="102" x2="138" y2="102" strokeOpacity="0.5" />
            <line x1="36" y1="140" x2="204" y2="140" strokeOpacity="0.35" />
          </g>
        ) : svgMotif === 'grocery' ? (
          <g stroke="currentColor" strokeWidth="1.5">
            <rect x="98" y="28" width="44" height="14" rx="2" fill="#E5E1D8" />
            <path d="M98 42 L86 64 V138 H154 V64 L142 42 Z" fill="#FAF9F7" />
            <rect x="94" y="78" width="52" height="40" fill="#F3ECE1" />
            <circle cx="120" cy="98" r="10" />
            <line x1="36" y1="138" x2="204" y2="138" strokeOpacity="0.35" />
          </g>
        ) : svgMotif === 'appliance' ? (
          <g stroke="currentColor" strokeWidth="1.5">
            <path d="M74 96 H166 L174 140 H66 L74 96 Z" fill="#FAF9F7" />
            <circle cx="120" cy="118" r="11" fill="#E5E1D8" />
            <rect x="92" y="44" width="56" height="52" rx="4" fill="#FAF9F7" />
            <rect x="88" y="36" width="64" height="8" rx="2" fill="#E5E1D8" />
            <path d="M148 56 H162 V82 H148" />
            <line x1="36" y1="140" x2="204" y2="140" strokeOpacity="0.35" />
          </g>
        ) : svgMotif === 'kettle' ? (
          <g stroke="currentColor" strokeWidth="1.5">
            <path d="M84 52 H152 L160 128 H76 L84 52 Z" fill="#FAF9F7" />
            <rect x="74" y="128" width="88" height="10" rx="2" fill="#E5E1D8" />
            <path d="M76 92 C58 84 54 64 46 58" />
            <path d="M154 62 H174 V110 H158" />
            <rect x="108" y="42" width="20" height="10" rx="2" fill="#E5E1D8" />
            <line x1="32" y1="138" x2="208" y2="138" strokeOpacity="0.35" />
          </g>
        ) : svgMotif === 'iron' ? (
          <g stroke="currentColor" strokeWidth="1.5">
            <path d="M46 124 H188 L178 136 H46 Z" fill="#E5E1D8" />
            <path d="M56 124 C74 84 128 74 176 96 L184 124 Z" fill="#FAF9F7" />
            <path d="M104 82 C122 58 164 58 176 96" />
            <line x1="32" y1="136" x2="208" y2="136" strokeOpacity="0.35" />
          </g>
        ) : svgMotif === 'speakers' ? (
          <g stroke="currentColor" strokeWidth="1.5">
            <rect x="44" y="34" width="60" height="108" rx="4" fill="#FAF9F7" />
            <circle cx="74" cy="64" r="12" />
            <circle cx="74" cy="108" r="20" />
            <circle cx="74" cy="108" r="6" fill="currentColor" />
            <rect x="136" y="34" width="60" height="108" rx="4" fill="#FAF9F7" />
            <circle cx="166" cy="64" r="12" />
            <circle cx="166" cy="108" r="20" />
            <circle cx="166" cy="108" r="6" fill="currentColor" />
            <line x1="28" y1="142" x2="212" y2="142" strokeOpacity="0.35" />
          </g>
        ) : svgMotif === 'stand' ? (
          <g stroke="currentColor" strokeWidth="1.5">
            <path d="M36 108 H204 L194 126 H46 L36 108 Z" fill="#FAF9F7" />
            <rect x="58" y="126" width="12" height="12" fill="#E5E1D8" />
            <rect x="170" y="126" width="12" height="12" fill="#E5E1D8" />
            <path d="M72 78 C72 95 104 95 104 78 Z" fill="#FAF9F7" />
            <path d="M132 72 C132 95 170 95 170 72 Z" fill="#FAF9F7" />
            <line x1="24" y1="138" x2="216" y2="138" strokeOpacity="0.3" />
          </g>
        ) : (
          <g stroke="currentColor" strokeWidth="1.5">
            <polygon points="38,108 188,108 206,86 58,86" fill="#FAF9F7" />
            <polygon points="38,108 188,108 188,124 38,124" fill="#E5E1D8" />
            <polygon points="188,108 206,86 206,102 188,124" fill="#D9D4C8" />
            <ellipse cx="118" cy="96" rx="28" ry="6" strokeOpacity="0.4" />
            <line x1="24" y1="136" x2="216" y2="136" strokeOpacity="0.3" />
          </g>
        )}
      </svg>
    </div>
  );
}
