import type { ReactNode } from 'react';
import { Box } from '@mui/material';

const ICON_PATHS = {
  grid: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
    </>
  ),
  stack: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 21h8m-4-4v4M7 4h10v7a5 5 0 0 1-10 0V4Zm0 2H4v2a4 4 0 0 0 3 4m10-6h3v2a4 4 0 0 1-3 4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  list: <path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1" />,
  filter: <path d="M4 7h16M7 12h10m-7 5h4" />,
  sort: <path d="M8 5v14m-3-3 3 3 3-3M16 19V5m-3 3 3-3 3 3" />,
  right: <path d="m9 6 6 6-6 6" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4m0 4h.01" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="6" width="16" height="14" rx="2" />
      <path d="M8 4v4m8-4v4M4 10h16" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  edit: <path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4" />,
  trash: <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />,
} as const satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICON_PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, display: 'block' }}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

const HERO_MARKS: [number, number, number][] = [
  [0, 0, 5], [2, 0, 3], [4, 0, 7], [6, 0, 9], [8, 0, 2],
  [0, 1, 6], [3, 1, 1], [4, 1, 9], [5, 1, 5], [8, 1, 8],
  [1, 2, 9], [2, 2, 8], [6, 2, 5], [7, 2, 6], [0, 3, 8],
  [4, 3, 6], [6, 3, 4], [8, 3, 3], [0, 4, 4], [2, 4, 6],
  [3, 4, 8], [4, 4, 5], [5, 4, 3], [8, 4, 1], [0, 5, 7],
  [4, 5, 2], [7, 5, 5], [8, 5, 6], [1, 6, 6], [3, 6, 5],
  [6, 6, 2], [7, 6, 8], [3, 7, 4], [4, 7, 1], [5, 7, 9],
  [8, 7, 5], [0, 8, 3], [4, 8, 8], [7, 8, 7], [8, 8, 9],
];

export function HeroArt() {
  return (
    <Box
      aria-hidden="true"
      sx={{
        pointerEvents: 'none',
        position: 'absolute',
        right: 0,
        top: '50%',
        transform: 'translateY(-50%)',
        display: { xs: 'none', md: 'block' },
        height: '116%',
        width: '43%',
      }}
    >
      <svg viewBox="0 0 420 270" width="100%" height="100%">
        <defs>
          <pattern id="sudoku-hero-dots" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#af644d" opacity=".28" />
          </pattern>
        </defs>
        <circle cx="251" cy="136" r="124" fill="url(#sudoku-hero-dots)" />
        <circle cx="251" cy="136" r="111" fill="none" stroke="#d58b73" strokeDasharray="3 6" />
        <g transform="translate(150 29) rotate(12 105 105)">
          <rect x="7" y="8" width="210" height="210" rx="12" fill="#d5846d" />
          <rect width="210" height="210" rx="12" fill="#fff9ef" stroke="#a95c44" strokeWidth="1.5" />
          <path d="M14 14h180v180H14z" fill="none" stroke="#975541" strokeWidth="1.4" />
          <path d="M94 94h20v20H94zM54 34h20v20H54zM134 134h20v20h-20z" fill="#f1a58e" />
          {Array.from({ length: 8 }, (_, i) => 34 + i * 20).map((v, i) => (
            <path
              key={v}
              d={`M${v} 14v180M14 ${v}h180`}
              stroke={i % 3 === 2 ? '#975541' : '#dcb39f'}
              strokeWidth={i % 3 === 2 ? 1.4 : 0.8}
            />
          ))}
          {HERO_MARKS.map(([x, y, n]) => (
            <text
              key={`${x}-${y}`}
              x={24 + x * 20}
              y={24 + y * 20}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="12"
              fontWeight="600"
              fill="#8e442f"
            >
              {n}
            </text>
          ))}
        </g>
        <path
          d="M109 58v26m-13-13h26M372 163v20m-10-10h20"
          stroke="#a84c32"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="117" cy="184" r="4" fill="#b6563a" />
        <circle cx="370" cy="81" r="3" fill="#b6563a" />
      </svg>
    </Box>
  );
}
