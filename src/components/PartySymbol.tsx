import React from 'react';
import { SymbolId } from '../types/game';

interface PartySymbolProps {
  symbol: SymbolId;
  color: string;
  size?: number;
  logoDataUrl?: string | null;
  className?: string;
}

export const PartySymbol: React.FC<PartySymbolProps> = ({
  symbol,
  color,
  size = 20,
  logoDataUrl,
  className = '',
}) => {
  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt="Party emblem"
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border border-slate-700 shrink-0 ${className}`}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {symbol === 'lotus' && (
        <>
          <path d="M12 3c2.2 3.2 2.2 6.8 0 9.5C9.8 9.8 9.8 6.2 12 3z" />
          <path d="M12 12.5c3.5-1 6-3.8 6.5-7.5-3.2 1-5.5 3.5-6.5 7.5z" />
          <path d="M12 12.5c-3.5-1-6-3.8-6.5-7.5 3.2 1 5.5 3.5 6.5 7.5z" />
          <path d="M5 14c2.5 2.5 5 3.5 7 3.5s4.5-1 7-3.5" />
          <path d="M4 19h16" />
        </>
      )}
      {symbol === 'bow' && (
        <>
          <path d="M6 4c5 4 5 12 0 16" />
          <path d="M6 4v16" />
          <path d="M4 12h16" />
          <path d="M17 9l3 3-3 3" />
        </>
      )}
      {symbol === 'torch' && (
        <>
          <path d="M12 2c2 2 2.5 4.2 1 6 1.5-1 2.8-.2 2.5 1.5-.3 2-1.8 3.5-3.5 3.5s-3.2-1.5-3.5-3.5C8.2 7.8 9.5 7 11 8c-1.5-1.8-1-4 1-6z" />
          <path d="M9.5 13h5l-1 8h-3l-1-8z" />
        </>
      )}
      {symbol === 'hand' && (
        <>
          <path d="M18 11V6a1 1 0 0 0-2 0v4" />
          <path d="M16 10V4a1 1 0 0 0-2 0v6" />
          <path d="M14 10V3a1 1 0 0 0-2 0v7" />
          <path d="M12 10V5a1 1 0 0 0-2 0v7" />
          <path d="M10 12l-2.5-2.5a1 1 0 0 0-1.5 1.3L9 16a5 5 0 0 0 9-3v-2" />
        </>
      )}
      {symbol === 'clock' && (
        <>
          <circle cx="12" cy="13" r="7" />
          <path d="M12 9v4l2.5 1.5" />
          <path d="M9 3h6" />
          <path d="M12 3v3" />
        </>
      )}
      {symbol === 'tutari' && (
        <>
          <path d="M4 18c4-1 7-4 9-9l6-4-3 7c-3 4-7 6-12 6z" />
          <path d="M15 7l4 4" />
          <circle cx="5" cy="18" r="1.5" />
        </>
      )}
      {symbol === 'engine' && (
        <>
          <rect x="4" y="9" width="14" height="7" rx="1" />
          <path d="M7 9V5h4v4" />
          <path d="M15 9V6h2v3" />
          <circle cx="8" cy="18" r="2" />
          <circle cx="15" cy="18" r="2" />
          <path d="M18 16l3 2H3" />
        </>
      )}
      {symbol === 'sun' && (
        <>
          <circle cx="12" cy="13" r="4" />
          <path d="M12 3v3M5.6 6.6l2.1 2.1M3 13h3M18.4 6.6l-2.1 2.1M21 13h-3M4 19h16" />
        </>
      )}
      {symbol === 'fort' && (
        <>
          <path d="M4 20h16" />
          <path d="M6 20V9h3v2h2V8h2v3h2V9h3v11" />
          <path d="M12 8V4l3 1.5L12 7" />
        </>
      )}
      {symbol === 'lion' && (
        <>
          <circle cx="12" cy="11" r="6" />
          <path d="M9 10h.01M15 10h.01" />
          <path d="M10 14c1.3 1 2.7 1 4 0" />
          <path d="M7 18l5 3 5-3" />
        </>
      )}
      {symbol === 'scale' && (
        <>
          <path d="M12 3v17" />
          <path d="M6 7h12" />
          <path d="M6 7l-2.5 6h5L6 7z" />
          <path d="M18 7l-2.5 6h5L18 7z" />
          <path d="M8 20h8" />
        </>
      )}
      {symbol === 'tree' && (
        <>
          <path d="M12 21v-8" />
          <path d="M12 13c-4 0-7-2.5-7-5.5C5 4.8 8 3 12 3s7 1.8 7 4.5c0 3-3 5.5-7 5.5z" />
          <path d="M8 21h8" />
        </>
      )}
      {symbol === 'wheel' && (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 4v6M12 14v6M4 12h6M14 12h6M6.3 6.3l4.2 4.2M13.5 13.5l4.2 4.2M17.7 6.3l-4.2 4.2M10.5 13.5l-4.2 4.2" />
        </>
      )}
      {symbol === 'star' && (
        <polygon points="12 3 14.9 8.8 21.3 9.7 16.6 14.2 17.7 20.6 12 17.5 6.3 20.6 7.4 14.2 2.7 9.7 9.1 8.8 12 3" />
      )}
    </svg>
  );
};
