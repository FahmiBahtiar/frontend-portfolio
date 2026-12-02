import React from 'react';

// Flat geometric mark matching the Arctic Ice palette
export function Logo({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="20"
        fill="#FFFFFF"
        stroke="#0c282d"
        strokeOpacity="0.12"
        strokeWidth="2"
      />
      <path
        d="M32 24 h21 c8.5 0 14.5 4.2 14.5 11.5 c0 5.2 -3.2 8.5 -7.5 9.8 c5.5 1.2 9.5 5.5 9.5 11.7 c0 8.5 -7.5 13 -16 13 h-21.5 z M40.5 32.5 v12.5 h11 c4.5 0 7.5 -2.2 7.5 -6.2 c0 -4.2 -3 -6.3 -7.5 -6.3 z M40.5 52.5 v14.5 h12 c5 0 8.5 -2.2 8.5 -7.2 c0 -4.8 -3.5 -7.3 -8.5 -7.3 z"
        fill="#0891b2"
      />
    </svg>
  );
}
