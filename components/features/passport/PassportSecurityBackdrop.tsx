import { useId } from 'react';

type BackdropProps = {
  variant: 'cover' | 'bio';
};

export function PassportGuillocheBackdrop({ variant }: BackdropProps) {
  const patternId = useId();
  const strokeColor = '#0891b2';
  const strokeOpacity = variant === 'cover' ? 0.075 : 0.055;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl" aria-hidden="true">
      <svg
        className="w-full h-full"
        viewBox="0 0 400 540"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <pattern id={patternId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M0 32 Q 16 16, 32 32 T 64 32"
              stroke={strokeColor}
              strokeWidth="0.7"
              strokeOpacity={strokeOpacity}
            />
            <path
              d="M0 48 Q 16 32, 32 48 T 64 48"
              stroke={strokeColor}
              strokeWidth="0.55"
              strokeOpacity={strokeOpacity * 0.85}
            />
            <path
              d="M0 16 Q 16 0, 32 16 T 64 16"
              stroke={strokeColor}
              strokeWidth="0.55"
              strokeOpacity={strokeOpacity * 0.85}
            />
          </pattern>
        </defs>
        <rect width="400" height="540" fill={`url(#${patternId})`} />
        {variant === 'bio' && (
          <g opacity="0.055" transform="translate(200 275)">
            <circle cx="0" cy="0" r="92" stroke="#0891b2" strokeWidth="1.2" />
            <circle cx="0" cy="0" r="76" stroke="#0891b2" strokeWidth="0.8" strokeDasharray="3 3" />
            <ellipse cx="0" cy="0" rx="42" ry="76" stroke="#0891b2" strokeWidth="0.8" />
            <line x1="-76" y1="0" x2="76" y2="0" stroke="#0891b2" strokeWidth="0.8" />
            <line x1="0" y1="-76" x2="0" y2="76" stroke="#0891b2" strokeWidth="0.8" />
          </g>
        )}
      </svg>
    </div>
  );
}

export function IcaoChipIcon({
  className = 'w-7 h-5',
  tone = 'light',
}: {
  className?: string;
  tone?: 'light' | 'dark';
}) {
  const stroke = tone === 'dark' ? '#6FD4E1' : '#0891b2';
  const fill = tone === 'dark' ? 'none' : '#E2F4F3';
  const centerFill = tone === 'dark' ? '#0c282d' : '#FFFFFF';

  return (
    <svg className={className} viewBox="0 0 32 22" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="30" height="20" rx="2.5" stroke={stroke} strokeWidth="1.5" fill={fill} />
      <line x1="1" y1="11" x2="11" y2="11" stroke={stroke} strokeWidth="1.5" />
      <line x1="21" y1="11" x2="31" y2="11" stroke={stroke} strokeWidth="1.5" />
      <circle cx="16" cy="11" r="4.5" stroke={stroke} strokeWidth="1.5" fill={centerFill} />
    </svg>
  );
}

export function PassportCrestEmblem({ className = 'w-28 h-28' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="#FFFFFF" fillOpacity="0.75" stroke="#0891b2" strokeOpacity="0.35" strokeWidth="1.2" />
      <circle
        cx="60"
        cy="60"
        r="47"
        stroke="#0c282d"
        strokeOpacity="0.18"
        strokeWidth="1"
        strokeDasharray="2 4"
      />
      <circle cx="60" cy="60" r="32" fill="#E2F4F3" fillOpacity="0.55" stroke="#0891b2" strokeOpacity="0.75" strokeWidth="1.4" />
      <ellipse cx="60" cy="60" rx="16" ry="32" stroke="#0891b2" strokeOpacity="0.45" strokeWidth="1" />
      <line x1="28" y1="60" x2="92" y2="60" stroke="#0891b2" strokeOpacity="0.45" strokeWidth="1" />
      <path d="M33 44 Q 60 50, 87 44" stroke="#0891b2" strokeOpacity="0.35" strokeWidth="0.9" />
      <path d="M33 76 Q 60 70, 87 76" stroke="#0891b2" strokeOpacity="0.35" strokeWidth="0.9" />
      <line x1="60" y1="10" x2="60" y2="20" stroke="#0891b2" strokeWidth="1.4" />
      <line x1="60" y1="100" x2="60" y2="110" stroke="#0891b2" strokeWidth="1.4" />
      <line x1="10" y1="60" x2="20" y2="60" stroke="#0891b2" strokeWidth="1.4" />
      <line x1="100" y1="60" x2="110" y2="60" stroke="#0891b2" strokeWidth="1.4" />
      <path
        d="M44 70 L55 52 L62 62 L68 54 L76 70"
        stroke="#0c282d"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M52 42 L60 35 L68 42"
        stroke="#0891b2"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type StampSealProps = {
  countryCode?: string;
  year?: string;
  className?: string;
};

export function PassportStampSeal({
  countryCode = 'IDN',
  year = '2025',
  className = '',
}: StampSealProps) {
  const code = (countryCode || 'IDN').toUpperCase().slice(0, 3);

  return (
    <svg className={`w-14 h-14 ${className}`} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r="29"
        stroke="#0891b2"
        strokeOpacity="0.45"
        strokeWidth="1.4"
        strokeDasharray="3 2"
      />
      <circle cx="32" cy="32" r="23" stroke="#0891b2" strokeOpacity="0.35" strokeWidth="1" />
      <text
        x="32"
        y="24"
        textAnchor="middle"
        fill="#0e7490"
        fillOpacity="0.75"
        fontSize="6.5"
        fontFamily="monospace"
        fontWeight="600"
        letterSpacing="1"
      >
        VERIFIED
      </text>
      <line x1="16" y1="28" x2="48" y2="28" stroke="#0891b2" strokeOpacity="0.35" strokeWidth="0.8" />
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fill="#0c282d"
        fillOpacity="0.8"
        fontSize="9"
        fontFamily="monospace"
        fontWeight="700"
        letterSpacing="1.5"
      >
        {code}
      </text>
      {year && (
        <text
          x="32"
          y="47"
          textAnchor="middle"
          fill="#0e7490"
          fillOpacity="0.7"
          fontSize="6.5"
          fontFamily="monospace"
          fontWeight="600"
        >
          {year}
        </text>
      )}
    </svg>
  );
}
