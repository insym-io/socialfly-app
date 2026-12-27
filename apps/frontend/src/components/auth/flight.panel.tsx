import { FC } from 'react';

// Where the flight crosses a day, a planned post waits: [x, y, picture colour]
const POSTS: [number, number, string][] = [
  [6, 512, '#b9ccff'],
  [206, 443, '#ffd9a8'],
  [406, 262, '#bfeccb'],
];

// The picture next to the sign in form: the plane of the logo flies over a week
// of planned posts. Decoration only, the words next to it say the same.
export const FlightPanel: FC<{ days: string[] }> = ({ days }) => {
  return (
    <svg
      viewBox="0 0 700 760"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      {days.map((day, index) => (
        <g key={day}>
          {index > 0 && (
            <line
              x1={index * 100}
              x2={index * 100}
              y1="0"
              y2="760"
              stroke="#fff"
              strokeOpacity="0.14"
            />
          )}
          <text
            x={index * 100 + 50}
            y="52"
            textAnchor="middle"
            fill="#fff"
            fillOpacity="0.7"
            fontSize="15"
            fontWeight="600"
          >
            {day}
          </text>
        </g>
      ))}
      <path
        d="M-20 545 C 150 530 290 470 390 350 S 520 220 588 184"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 11"
      />
      {POSTS.map(([x, y, colour]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <rect width="88" height="46" rx="10" fill="#fff" />
          <rect x="8" y="8" width="30" height="30" rx="7" fill={colour} />
          <rect x="45" y="14" width="35" height="6" rx="3" fill="#0d1320" />
          <rect x="45" y="26" width="24" height="6" rx="3" fill="#c6d0e4" />
        </g>
      ))}
      <g transform="translate(520 68) scale(0.17)">
        <path d="M196 520 828 236 640 800 486 610Z" fill="#fff" />
        <path d="M486 610 828 236 420 566 434 752Z" fill="#b9ccff" />
      </g>
    </svg>
  );
};
