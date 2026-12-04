import React from 'react';
import { CorridorArea } from '../data/venuesRoster';

/**
 * Custom Wildwood Pulse Crest Logo — Neon Ferris Wheel rising over an Atlantic ocean wave
 */
export function WildwoodPulseLogo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <div
      className={`relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#0b1f3a] via-[#0e2a4a] to-[#061324] border border-cyan-400/40 shadow-[0_0_20px_rgba(34,211,238,0.22),0_0_12px_rgba(251,146,60,0.18)] overflow-hidden shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Subtle twilight sunset glow behind wheel */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(251,146,60,0.32),transparent_65%)]" />
      <svg viewBox="0 0 44 44" className="relative h-8 w-8" fill="none">
        <defs>
          <linearGradient id="wwSunset" x1="8" y1="6" x2="36" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="55%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <linearGradient id="wwWave" x1="4" y1="30" x2="40" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        {/* Ferris Wheel outer & inner rings */}
        <circle cx="22" cy="18" r="11.5" stroke="url(#wwSunset)" strokeWidth="2.1" />
        <circle cx="22" cy="18" r="7" stroke="#fbbf24" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2 2" />
        {/* Spokes */}
        <path
          d="M22 6.5V29.5M10.5 18H33.5M13.9 9.9L30.1 26.1M30.1 9.9L13.9 26.1"
          stroke="#fde68a"
          strokeOpacity="0.65"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* Neon Gondola Lights */}
        <circle cx="22" cy="6.5" r="1.5" fill="#fbbf24" />
        <circle cx="33.5" cy="18" r="1.5" fill="#22d3ee" />
        <circle cx="10.5" cy="18" r="1.5" fill="#fb7185" />
        <circle cx="30.1" cy="9.9" r="1.3" fill="#fde68a" />
        <circle cx="13.9" cy="9.9" r="1.3" fill="#38bdf8" />
        {/* Hub & A-Frame Pier Support */}
        <circle cx="22" cy="18" r="2.2" fill="#fbbf24" />
        <path d="M16.5 31L22 18L27.5 31" stroke="#94a3b8" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        {/* Atlantic Ocean Wave */}
        <path
          d="M4 33.5C8.5 30.2 13 30.2 17.5 33.5C22 36.8 26.5 36.8 31 33.5C34.2 31.1 37.2 30.8 40 32.5"
          stroke="url(#wwWave)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M8 38C12 35.8 15.8 35.8 19.5 38C23.2 40.2 27 40.2 31 38C33.5 36.6 35.8 36.4 38 37.4"
          stroke="#22d3ee"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * Slim Ambient Twilight Wildwood Boardwalk Skyline & Animated Ocean Wave Edge
 * Positioned as a pointer-events-none backdrop behind the sticky header.
 */
export function BoardwalkHeaderBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Subtle Twilight Sunset & Seafoam Horizon Glow */}
      <div className="absolute -top-12 left-1/4 h-32 w-80 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="absolute -top-10 right-1/5 h-32 w-80 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 h-24 w-96 rounded-full bg-rose-500/8 blur-3xl" />

      {/* Right-aligned Morey's Piers Ferris Wheel & Palm Silhouette */}
      <svg
        viewBox="0 0 640 120"
        preserveAspectRatio="xMaxYMax slice"
        className="absolute right-0 bottom-0 h-full w-[520px] sm:w-[680px] opacity-[0.22]"
        fill="none"
      >
        {/* Distant Ferris Wheel (Morey's Mariner's Pier vibe) */}
        <g transform="translate(470, 12)">
          <circle cx="48" cy="48" r="42" stroke="#22d3ee" strokeWidth="1.5" strokeOpacity="0.7" />
          <circle cx="48" cy="48" r="30" stroke="#fbbf24" strokeWidth="1" strokeDasharray="3 4" strokeOpacity="0.65" />
          <circle cx="48" cy="48" r="14" stroke="#fb7185" strokeWidth="1" strokeOpacity="0.6" />
          <path
            d="M48 6V90M6 48H90M18 18L78 78M78 18L18 78M27 12L69 84M69 12L27 84"
            stroke="#38bdf8"
            strokeOpacity="0.35"
            strokeWidth="0.9"
          />
          {/* Tiny neon rim dots */}
          <circle cx="48" cy="6" r="2" fill="#fbbf24" />
          <circle cx="90" cy="48" r="2" fill="#22d3ee" />
          <circle cx="6" cy="48" r="2" fill="#fb7185" />
          <circle cx="78" cy="18" r="1.8" fill="#fb7185" />
          <circle cx="18" cy="18" r="1.8" fill="#22d3ee" />
          <circle cx="78" cy="78" r="1.8" fill="#fbbf24" />
          <circle cx="18" cy="78" r="1.8" fill="#fbbf24" />
          <path d="M28 104L48 48L68 104" stroke="#64748b" strokeWidth="2.2" />
        </g>

        {/* Roller Coaster Arch Silhouette */}
        <path
          d="M250 112 Q 295 36, 340 84 T 430 62 T 480 112"
          stroke="#fb7185"
          strokeOpacity="0.4"
          strokeWidth="1.4"
        />
        <path
          d="M275 82 V 112 M300 58 V 112 M325 72 V 112 M355 82 V 112 M385 68 V 112 M415 62 V 112"
          stroke="#475569"
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {/* Retro Doo-Wop Palm Silhouette */}
        <g transform="translate(572, 42)" stroke="#22d3ee" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round">
          <path d="M18 72 Q 16 42, 22 22" strokeWidth="2.2" />
          <path d="M22 22 Q 4 14, -2 24" />
          <path d="M22 22 Q 10 4, 2 8" />
          <path d="M22 22 Q 36 8, 46 16" />
          <path d="M22 22 Q 40 20, 48 32" />
          <path d="M22 22 Q 26 4, 34 2" />
        </g>

        {/* Boardwalk Horizon Line */}
        <line x1="120" y1="110" x2="640" y2="110" stroke="#38bdf8" strokeOpacity="0.25" strokeWidth="1" />
      </svg>

      {/* Subtle Animated Neon Ocean Wave Edge along bottom of header */}
      <svg
        viewBox="0 0 1200 16"
        preserveAspectRatio="none"
        className="wildwood-wave-drift absolute bottom-0 left-0 h-2.5 w-[200%] opacity-55"
        fill="none"
      >
        <defs>
          <linearGradient id="headerWaveLine" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.2" />
            <stop offset="25%" stopColor="#fbbf24" stopOpacity="0.5" />
            <stop offset="50%" stopColor="#fb7185" stopOpacity="0.45" />
            <stop offset="75%" stopColor="#22d3ee" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path
          d="M0 10 Q 50 2, 100 10 T 200 10 T 300 10 T 400 10 T 500 10 T 600 10 T 700 10 T 800 10 T 900 10 T 1000 10 T 1100 10 T 1200 10"
          stroke="url(#headerWaveLine)"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  );
}

/**
 * Custom Wildwood & Cape May Landmark Icons for the Corridor Area Filter Pills
 */
export function CorridorLandmarkIcon({
  areaId,
  active = false,
}: {
  areaId: string;
  active?: boolean;
}) {
  const baseClass = `h-4 w-4 shrink-0 transition-colors ${
    active ? 'text-cyan-300' : 'text-slate-400'
  }`;

  switch (areaId) {
    case 'North Wildwood':
      // Hereford Inlet Lighthouse
      return (
        <svg viewBox="0 0 20 20" className={baseClass} fill="none" aria-hidden="true">
          <path d="M10 2L12.5 5H7.5L10 2Z" fill={active ? '#fbbf24' : 'currentColor'} />
          <rect x="8.2" y="5" width="3.6" height="2.6" stroke="currentColor" strokeWidth="1.2" />
          <path d="M7.8 7.6L6.8 17.5H13.2L12.2 7.6H7.8Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M7.4 11.2H12.6M7.1 14.3H12.9" stroke={active ? '#fb7185' : 'currentColor'} strokeWidth="1.2" />
          <path d="M14 5.5L17.5 4.2M14 6.5L17.5 7.2M6 5.5L2.5 4.2" stroke="#fbbf24" strokeOpacity={active ? '0.95' : '0.45'} strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );

    case 'Wildwood':
      // Morey's Piers Ferris Wheel
      return (
        <svg viewBox="0 0 20 20" className={baseClass} fill="none" aria-hidden="true">
          <circle cx="10" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="10" cy="9" r="1.4" fill={active ? '#fbbf24' : 'currentColor'} />
          <path d="M10 2.8V15.2M3.8 9H16.2M5.6 4.6L14.4 13.4M14.4 4.6L5.6 13.4" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1" />
          <path d="M6.8 17.8L10 9L13.2 17.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="10" cy="2.8" r="1.1" fill={active ? '#fb7185' : 'currentColor'} />
        </svg>
      );

    case 'Wildwood Crest':
      // Beach Umbrella & Ocean Wave
      return (
        <svg viewBox="0 0 20 20" className={baseClass} fill="none" aria-hidden="true">
          <path d="M3.5 10.2C4.2 5.8 7 3.8 10 3.8C13 3.8 15.8 5.8 16.5 10.2H3.5Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M10 3.8V15.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M10 3.8C8.5 6 8 8 7.8 10.2M10 3.8C11.5 6 12 8 12.2 10.2" stroke={active ? '#fbbf24' : 'currentColor'} strokeOpacity="0.7" strokeWidth="1.1" />
          <path d="M3 16.5C5.2 15.1 7.5 15.1 10 16.5C12.5 17.9 14.8 17.9 17 16.5" stroke={active ? '#22d3ee' : 'currentColor'} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'Cape May':
      // Cape May Lighthouse
      return (
        <svg viewBox="0 0 20 20" className={baseClass} fill="none" aria-hidden="true">
          <path d="M8.5 4.2H11.5L10 2L8.5 4.2Z" fill={active ? '#fb7185' : 'currentColor'} />
          <rect x="8.6" y="4.2" width="2.8" height="2.4" fill={active ? '#fbbf24' : 'none'} stroke="currentColor" strokeWidth="1.1" />
          <path d="M8.2 6.6L6.6 17.5H13.4L11.8 6.6H8.2Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
          <line x1="5" y1="17.5" x2="15" y2="17.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M13 5.2L16.5 4.5M7 5.2L3.5 4.5" stroke="#fbbf24" strokeOpacity={active ? '0.9' : '0.4'} strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );

    case 'North Cape May & Off-Island':
      // Sunset Over Delaware Bay
      return (
        <svg viewBox="0 0 20 20" className={baseClass} fill="none" aria-hidden="true">
          <path d="M5.5 12.2A4.5 4.5 0 0 1 14.5 12.2" stroke={active ? '#fbbf24' : 'currentColor'} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M10 4V5.8M5 6.5L6.2 7.7M15 6.5L13.8 7.7" stroke={active ? '#fb7185' : 'currentColor'} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M2.5 13.2H17.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M4 16C6 14.9 8 14.9 10 16C12 17.1 14 17.1 16 16" stroke={active ? '#22d3ee' : 'currentColor'} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    default:
      // All Corridor — Atlantic Ocean Wave Crest
      return (
        <svg viewBox="0 0 20 20" className={baseClass} fill="none" aria-hidden="true">
          <path
            d="M2.5 11.5C5 8.5 7.5 8.5 10 11.5C12.5 14.5 15 14.5 17.5 11.5"
            stroke={active ? '#22d3ee' : 'currentColor'}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M3.5 7C5.8 4.8 8 4.8 10 7C12 9.2 14.2 9.2 16.5 7"
            stroke={active ? '#fbbf24' : 'currentColor'}
            strokeOpacity="0.8"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M4.5 15.5C6.5 14 8.2 14 10 15.5C11.8 17 13.5 17 15.5 15.5"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

/**
 * Fixed Left & Right Desktop Side-Rail Wildwood Postcard Galleries
 * Utilizes the wide-screen side margins (>= 1380px) outside the centered max-w-6xl timeline
 * without ever overlapping event cards.
 */
export function WildwoodSideGalleries({
  onSelectArea,
}: {
  onSelectArea?: (area: 'all' | CorridorArea) => void;
}) {
  return (
    <>
      {/* LEFT SIDE RAIL — Welcome to the Wildwoods + Sightseer Tram Car + DOO/WW Medallion */}
      <aside
        aria-label="Wildwood Landmark Postcards Left"
        className="hidden min-[1380px]:flex fixed left-2.5 min-[1560px]:left-4 top-36 bottom-10 z-10 w-[112px] min-[1500px]:w-[155px] min-[1680px]:w-[215px] min-[1860px]:w-[255px] flex-col items-center justify-center gap-6 pointer-events-none select-none"
      >
        {/* Postcard 1: Welcome to the Wildwoods Sign */}
        <button
          type="button"
          onClick={() => onSelectArea?.('Wildwood')}
          className="pointer-events-auto group w-full -rotate-2 hover:rotate-0 hover:scale-[1.04] transition-all duration-300 rounded-2xl border border-cyan-400/30 bg-[#08172d]/85 p-1.5 shadow-[0_12px_32px_rgba(2,12,27,0.7),0_0_20px_rgba(34,211,238,0.12)] backdrop-blur-md text-left cursor-pointer"
          title="Filter to Wildwood venues"
        >
          <div className="relative overflow-hidden rounded-xl aspect-[16/10] bg-slate-900">
            <img
              src="/wildwood/welcome-wildwoods-sign.jpg"
              alt="Welcome to the Wildwoods New Jersey sign"
              className="h-full w-full object-cover brightness-95 group-hover:brightness-105 transition duration-300"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050e1d]/75 via-transparent to-transparent" />
          </div>
          <div className="px-1.5 pt-1.5 pb-0.5">
            <p className="font-doowop text-[11px] min-[1680px]:text-xs tracking-wide text-amber-300 leading-tight truncate">
              Welcome to the Wildwoods
            </p>
            <p className="text-[10px] text-cyan-200/70 truncate hidden min-[1500px]:block">
              Rio Grande Ave • Doo-Wop Gateway
            </p>
          </div>
        </button>

        {/* Postcard 2: Sightseer Tram Car */}
        <button
          type="button"
          onClick={() => onSelectArea?.('North Wildwood')}
          className="pointer-events-auto group w-full rotate-2 hover:rotate-0 hover:scale-[1.04] transition-all duration-300 rounded-2xl border border-amber-400/30 bg-[#08172d]/85 p-1.5 shadow-[0_12px_32px_rgba(2,12,27,0.7),0_0_20px_rgba(251,191,36,0.12)] backdrop-blur-md text-left cursor-pointer"
          title="Filter to North Wildwood & Boardwalk venues"
        >
          <div className="relative overflow-hidden rounded-xl aspect-[16/10] bg-slate-900">
            <img
              src="/wildwood/sightseer-tramcar.jpg"
              alt="Wildwood Boardwalk Sightseer Tram Car"
              className="h-full w-full object-cover brightness-95 group-hover:brightness-105 transition duration-300"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050e1d]/75 via-transparent to-transparent" />
          </div>
          <div className="px-1.5 pt-1.5 pb-0.5">
            <p className="font-doowop text-[11px] min-[1680px]:text-xs tracking-wide text-yellow-300 leading-tight truncate">
              Boardwalk Sightseer
            </p>
            <p className="text-[10px] text-slate-300/75 truncate hidden min-[1500px]:block">
              &ldquo;Watch the Tram Car, Please!&rdquo;
            </p>
          </div>
        </button>

        {/* Iconic DOO / WW Circular Sticker Medallion */}
        <button
          type="button"
          onClick={() => onSelectArea?.('all')}
          className="pointer-events-auto group relative flex flex-col items-center gap-1.5 hover:scale-105 transition-transform duration-300 cursor-pointer"
          title="Show All Wildwood to Cape May Corridor Spots"
        >
          <div className="relative rounded-full p-1 bg-gradient-to-tr from-cyan-400/60 via-amber-400/60 to-rose-400/60 shadow-[0_0_24px_rgba(34,211,238,0.28)]">
            <img
              src="/wildwood/doo-ww-sticker.png"
              alt="DOO WW Wildwood decal"
              className="h-16 w-16 min-[1680px]:h-20 min-[1680px]:w-20 rounded-full bg-white object-contain shadow-inner"
              loading="lazy"
            />
          </div>
          <span className="rounded-full border border-cyan-400/30 bg-[#07152a]/90 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-cyan-200/90 shadow">
            Five Mile Island
          </span>
        </button>
      </aside>

      {/* RIGHT SIDE RAIL — WILDWOODS Boardwalk Sign & Beach Balls + Wildwood Crest Arch */}
      <aside
        aria-label="Wildwood Landmark Postcards Right"
        className="hidden min-[1380px]:flex fixed right-2.5 min-[1560px]:right-4 top-36 bottom-10 z-10 w-[112px] min-[1500px]:w-[155px] min-[1680px]:w-[215px] min-[1860px]:w-[255px] flex-col items-center justify-center gap-6 pointer-events-none select-none"
      >
        {/* Postcard 1: WILDWOODS Boardwalk Sign & Giant Beach Balls */}
        <button
          type="button"
          onClick={() => onSelectArea?.('all')}
          className="pointer-events-auto group w-full rotate-2 hover:rotate-0 hover:scale-[1.04] transition-all duration-300 rounded-2xl border border-rose-400/30 bg-[#08172d]/85 p-1.5 shadow-[0_12px_32px_rgba(2,12,27,0.7),0_0_20px_rgba(251,113,133,0.12)] backdrop-blur-md text-left cursor-pointer"
          title="View All Corridor Venues"
        >
          <div className="relative overflow-hidden rounded-xl aspect-[16/10] bg-slate-900">
            <img
              src="/wildwood/wildwoods-sign-balls.jpg"
              alt="Giant WILDWOODS Boardwalk sign and beach balls"
              className="h-full w-full object-cover brightness-95 group-hover:brightness-105 transition duration-300"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050e1d]/75 via-transparent to-transparent" />
          </div>
          <div className="px-1.5 pt-1.5 pb-0.5">
            <p className="font-doowop text-[11px] min-[1680px]:text-xs tracking-wide text-cyan-300 leading-tight truncate">
              The Wildwoods Sign
            </p>
            <p className="text-[10px] text-slate-300/75 truncate hidden min-[1500px]:block">
              Rio Grande &amp; The Boardwalk
            </p>
          </div>
        </button>

        {/* Postcard 2: Wildwood Crest Arch */}
        <button
          type="button"
          onClick={() => onSelectArea?.('Wildwood Crest')}
          className="pointer-events-auto group w-full -rotate-2 hover:rotate-0 hover:scale-[1.04] transition-all duration-300 rounded-2xl border border-sky-400/30 bg-[#08172d]/85 p-1.5 shadow-[0_12px_32px_rgba(2,12,27,0.7),0_0_20px_rgba(56,189,248,0.12)] backdrop-blur-md text-left cursor-pointer"
          title="Filter to Wildwood Crest & Two Mile venues"
        >
          <div className="relative overflow-hidden rounded-xl aspect-[16/10] bg-slate-900">
            <img
              src="/wildwood/wildwood-crest-arch.jpg"
              alt="Wildwood Crest Boardwalk Bike Path Arch"
              className="h-full w-full object-cover brightness-95 group-hover:brightness-105 transition duration-300"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050e1d]/75 via-transparent to-transparent" />
          </div>
          <div className="px-1.5 pt-1.5 pb-0.5">
            <p className="font-doowop text-[11px] min-[1680px]:text-xs tracking-wide text-sky-300 leading-tight truncate">
              Wildwood Crest Arch
            </p>
            <p className="text-[10px] text-slate-300/75 truncate hidden min-[1500px]:block">
              Bike Path &amp; Two Mile Landing
            </p>
          </div>
        </button>

        {/* Retro Neon Shore Stamp */}
        <div className="w-full rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-[#081830]/90 to-[#061122]/90 px-3 py-2.5 text-center shadow-lg backdrop-blur-md">
          <div className="font-doowop text-xs min-[1680px]:text-sm bg-gradient-to-r from-amber-300 via-rose-300 to-cyan-300 bg-clip-text text-transparent">
            NJ SHORE NIGHTLIFE
          </div>
          <p className="mt-0.5 text-[10px] text-slate-400 hidden min-[1500px]:block">
            Anglesea • Wildwood • Crest • Cape May
          </p>
        </div>
      </aside>
    </>
  );
}

/**
 * Compact Scenic Wildwood Landmark Hero Strip (visible on mobile, tablet & desktop)
 * Dynamically showcases the matching Wildwood landmark photo as you switch corridor zones.
 */
export function WildwoodScenicBanner({
  selectedArea,
  onSelectArea,
}: {
  selectedArea: 'all' | CorridorArea;
  onSelectArea: (area: 'all' | CorridorArea) => void;
}) {
  const bannerConfig =
    selectedArea === 'Wildwood'
      ? {
          image: '/wildwood/welcome-wildwoods-sign.jpg',
          eyebrow: 'Welcome to the Wildwoods • NJ',
          headline: 'Wildwood & Boardwalk Hotspots',
          objectPos: 'object-center',
        }
      : selectedArea === 'Wildwood Crest'
      ? {
          image: '/wildwood/wildwood-crest-arch.jpg',
          eyebrow: 'Wildwood Crest • Bike Path & Beach',
          headline: 'Wildwood Crest & Two Mile Landing',
          objectPos: 'object-center',
        }
      : selectedArea === 'North Wildwood'
      ? {
          image: '/wildwood/sightseer-tramcar.jpg',
          eyebrow: 'Watch the Tram Car, Please!',
          headline: 'North Wildwood & Anglesea Pubs',
          objectPos: 'object-center',
        }
      : {
          image: '/wildwood/wildwoods-sign-balls.jpg',
          eyebrow: 'Five Mile Island • Live Shore Guide',
          headline: 'Welcome to the Wildwoods',
          objectPos: 'object-[center_42%]',
        };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#07152a] shadow-[0_12px_36px_rgba(2,12,27,0.65)]">
      {/* Background Panoramic Landmark Photo */}
      <img
        src={bannerConfig.image}
        alt={bannerConfig.headline}
        className={`absolute inset-0 h-full w-full object-cover ${bannerConfig.objectPos} opacity-55 transition-all duration-500`}
      />
      {/* Deep Atlantic Twilight Gradient Overlay for Crisp Text Contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#050e1d]/95 via-[#061429]/72 to-[#050e1d]/85" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050e1d]/85 via-transparent to-[#050e1d]/30" />

      <div className="relative z-10 flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5 sm:py-4">
        {/* Left: Circular DOO / WW Decal + Retro Doo-Wop Copy */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0 rounded-full p-0.5 bg-gradient-to-tr from-cyan-400 via-amber-400 to-rose-400 shadow-[0_0_18px_rgba(34,211,238,0.35)]">
            <img
              src="/wildwood/doo-ww-sticker.png"
              alt="DOO WW Wildwood sticker"
              className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-white object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-cyan-300 truncate">
              {bannerConfig.eyebrow}
            </p>
            <h2 className="font-doowop wildwood-neon-title text-lg sm:text-2xl tracking-wide bg-gradient-to-r from-white via-amber-200 to-cyan-200 bg-clip-text text-transparent leading-tight truncate">
              {bannerConfig.headline}
            </h2>
            <p className="text-[11px] text-slate-300/90 hidden sm:block">
              Happy Hours, Raw Bars, Daily Specials &amp; Live Bands from Anglesea to Cape May
            </p>
          </div>
        </div>

        {/* Right: Interactive Fanned Wildwood Landmark Mini-Postcards (sm+ screens) */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectArea('Wildwood')}
            className={`group relative h-14 w-22 overflow-hidden rounded-xl border transition-all duration-200 hover:scale-105 hover:-rotate-1 cursor-pointer ${
              selectedArea === 'Wildwood'
                ? 'border-amber-400 ring-2 ring-amber-400/40 scale-105'
                : 'border-white/25 -rotate-2 opacity-90 hover:opacity-100'
            }`}
            title="Wildwood — Welcome to the Wildwoods Sign"
          >
            <img
              src="/wildwood/welcome-wildwoods-sign.jpg"
              alt="Welcome to the Wildwoods"
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 bg-[#050e1d]/80 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-200 truncate">
              Wildwood
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectArea('North Wildwood')}
            className={`group relative h-14 w-22 overflow-hidden rounded-xl border transition-all duration-200 hover:scale-105 hover:rotate-1 cursor-pointer ${
              selectedArea === 'North Wildwood'
                ? 'border-yellow-400 ring-2 ring-yellow-400/40 scale-105'
                : 'border-white/25 rotate-2 opacity-90 hover:opacity-100'
            }`}
            title="North Wildwood — Sightseer Tram Car"
          >
            <img
              src="/wildwood/sightseer-tramcar.jpg"
              alt="Sightseer Tram Car"
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 bg-[#050e1d]/80 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-yellow-200 truncate">
              Boardwalk
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectArea('Wildwood Crest')}
            className={`group relative h-14 w-22 overflow-hidden rounded-xl border transition-all duration-200 hover:scale-105 hover:-rotate-1 cursor-pointer ${
              selectedArea === 'Wildwood Crest'
                ? 'border-cyan-400 ring-2 ring-cyan-400/40 scale-105'
                : 'border-white/25 -rotate-2 opacity-90 hover:opacity-100'
            }`}
            title="Wildwood Crest — Bike Path Arch"
          >
            <img
              src="/wildwood/wildwood-crest-arch.jpg"
              alt="Wildwood Crest Arch"
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 bg-[#050e1d]/80 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-cyan-200 truncate">
              The Crest
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Playful Wildwood Boardwalk Footer Skyline & Sign-off with Sightseer Tram Car & DOO/WW Decal
 */
export function BoardwalkFooterSkyline() {
  return (
    <div className="relative overflow-hidden rounded-t-xl border-b border-cyan-500/15 bg-gradient-to-r from-[#071428] via-[#0a1c36] to-[#071428] px-4 py-3">
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/wildwood/doo-ww-sticker.png"
            alt="DOO WW"
            className="h-7 w-7 rounded-full bg-white p-0.5 shadow-[0_0_10px_rgba(34,211,238,0.35)] shrink-0"
          />
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
            <span className="font-doowop text-xs sm:text-sm tracking-wide bg-gradient-to-r from-amber-300 via-rose-300 to-cyan-300 bg-clip-text text-transparent">
              &ldquo;Watch the tram car, please!&rdquo;
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-medium text-cyan-200/75">
            Five Mile Island &amp; Cape May • Live Shore Guide
          </span>
          <img
            src="/wildwood/sightseer-tramcar.jpg"
            alt="Wildwood Sightseer Tram Car"
            className="hidden sm:block h-8 w-14 rounded-lg object-cover border border-amber-400/35 shadow-md"
          />
        </div>
      </div>
      {/* Subtle Mini Skyline Silhouette on Right */}
      <svg
        viewBox="0 0 360 48"
        className="pointer-events-none absolute right-16 bottom-0 h-11 w-72 opacity-15"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="290" cy="24" r="18" stroke="#22d3ee" strokeWidth="1.3" />
        <path d="M290 6V42M272 24H308M277 11L303 37M303 11L277 37" stroke="#fbbf24" strokeWidth="0.9" />
        <path d="M281 46L290 24L299 46" stroke="#94a3b8" strokeWidth="1.5" />
        <path d="M180 46 Q 210 14, 240 34 T 270 46" stroke="#fb7185" strokeWidth="1.2" />
        <path d="M10 42 Q 90 36, 170 42 T 350 42" stroke="#38bdf8" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
