import React from 'react';

export default function Logo({ size = 38, showWordmark = true, compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      {/* Iconic Brand Emblem */}
      <div
        style={{ width: size, height: size }}
        className="relative flex items-center justify-center rounded-[13px] p-[1.5px] bg-gradient-to-br from-emerald-400 via-sky-400 to-rose-500 shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-400/35 transition-shadow"
      >
        <div className="w-full h-full rounded-[11.5px] bg-gradient-to-br from-[#070E1C] via-[#0B1528] to-[#060B15] flex items-center justify-center overflow-hidden relative">
          {/* Subtle inner glow */}
          <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-emerald-400/25 blur-md" />
          <div className="absolute -bottom-2 -left-2 w-6 h-6 rounded-full bg-rose-500/20 blur-md" />

          <svg viewBox="0 0 44 44" className="w-[82%] h-[82%] relative z-10" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="tpBrandStroke" x1="4" y1="26" x2="40" y2="12" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="38%" stopColor="#10B981" />
                <stop offset="68%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
              <linearGradient id="tpAreaGlow" x1="22" y1="10" x2="22" y2="38" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Subtle mini bars behind pulse wave */}
            <rect x="7" y="26" width="3.5" height="9" rx="1.5" fill="#38BDF8" fillOpacity="0.32" />
            <rect x="13.5" y="19" width="3.5" height="16" rx="1.5" fill="#10B981" fillOpacity="0.38" />
            <rect x="20" y="24" width="3.5" height="11" rx="1.5" fill="#F43F5E" fillOpacity="0.36" />
            <rect x="26.5" y="17" width="3.5" height="18" rx="1.5" fill="#10B981" fillOpacity="0.38" />
            <rect x="33" y="13" width="3.5" height="22" rx="1.5" fill="#34D399" fillOpacity="0.45" />

            {/* Crisp Pulse Wave + Growth Arrow */}
            <path
              d="M4 27L10 27L15 13.5L21.8 30.5L28 19L35.5 11.5"
              stroke="url(#tpBrandStroke)"
              strokeWidth="3.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Arrow head */}
            <path
              d="M31.2 11.2H36V16"
              stroke="#34D399"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Peak & Dip jewel nodes */}
            <circle cx="15" cy="13.5" r="2.7" fill="#10B981" stroke="#070E1C" strokeWidth="1" />
            <circle cx="21.8" cy="30.5" r="2.7" fill="#F43F5E" stroke="#070E1C" strokeWidth="1" />
          </svg>
        </div>
      </div>

      {/* Stylized Brand Wordmark */}
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div className="flex items-baseline gap-0">
            <span className="font-display font-extrabold tracking-[-0.04em] text-[21px] text-[var(--text)]">
              Trend
            </span>
            <span className="font-display font-extrabold tracking-[-0.04em] text-[21px] text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400">
              Pulse
            </span>
            <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981] mb-[3px]" />
          </div>
          {!compact && (
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="h-[2px] w-4 rounded-full bg-gradient-to-r from-emerald-400 to-sky-400" />
              <span className="text-[9px] font-bold tracking-[0.18em] uppercase text-[var(--text-muted)]">
                AI BI Studio
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
