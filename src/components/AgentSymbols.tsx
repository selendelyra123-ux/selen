import React from 'react';
import { AgentId, SecurityAgentId } from '../types';

interface SymbolProps {
  className?: string;
  size?: number;
}

/**
 * Distinctive futuristic animated geometric emblems for the 9 AI department agents
 * and 4 Industry Security agents. Only AI CEO & AI COO use realistic portraits.
 */
export const DepartmentSymbol: React.FC<SymbolProps & { agentId: AgentId }> = ({
  agentId,
  size = 44,
  className = '',
}) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    className: `shrink-0 ${className}`,
    'aria-hidden': true as const,
  };

  switch (agentId) {
    case 'marketing':
      // Expanding orbital broadcast beacon
      return (
        <svg {...common}>
          <g className="animate-orbit-slow" style={{ transformOrigin: '24px 24px' }}>
            <circle cx="24" cy="24" r="18" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="3 4" />
            <circle cx="24" cy="6" r="1.8" fill="#ffffff" />
          </g>
          <path d="M24 11L35 24L24 37L13 24L24 11Z" stroke="rgba(255,255,255,0.82)" strokeWidth="1.2" />
          <path d="M24 17L30 24L24 31L18 24L24 17Z" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <circle cx="24" cy="24" r="2.2" fill="#ffffff" />
        </svg>
      );
    case 'sales':
      // Ascending geometric arrow prism
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="18" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          <g className="animate-pulse-ring" style={{ transformOrigin: '24px 24px' }}>
            <polygon points="24,8 37,33 24,27 11,33" stroke="rgba(255,255,255,0.86)" strokeWidth="1.25" />
          </g>
          <line x1="24" y1="8" x2="24" y2="39" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
          <circle cx="24" cy="22" r="2" fill="#ffffff" />
        </svg>
      );
    case 'research':
      // Celestial astrolabe reticle
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
          <g className="animate-orbit-slow" style={{ transformOrigin: '24px 24px' }}>
            <ellipse cx="24" cy="24" rx="17" ry="7" stroke="rgba(255,255,255,0.75)" strokeWidth="1.1" />
          </g>
          <g className="animate-orbit-reverse" style={{ transformOrigin: '24px 24px' }}>
            <ellipse cx="24" cy="24" rx="7" ry="17" stroke="rgba(255,255,255,0.5)" strokeWidth="1.1" />
          </g>
          <circle cx="24" cy="24" r="2.4" fill="#ffffff" />
        </svg>
      );
    case 'product':
      // Isometric layered cube
      return (
        <svg {...common}>
          <g className="animate-pulse-ring" style={{ transformOrigin: '24px 24px' }}>
            <polygon points="24,7 38,15 38,33 24,41 10,33 10,15" stroke="rgba(255,255,255,0.78)" strokeWidth="1.2" />
          </g>
          <path d="M10 15L24 23L38 15M24 23V41" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <polygon points="24,14 31,18 24,22 17,18" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.85)" strokeWidth="1" />
        </svg>
      );
    case 'webdev':
      // Precision wire lattice brackets
      return (
        <svg {...common}>
          <rect x="8" y="10" width="32" height="28" rx="4" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <path d="M18 19L13 24L18 29" stroke="rgba(255,255,255,0.88)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M30 19L35 24L30 29" stroke="rgba(255,255,255,0.88)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <g className="animate-pulse-ring" style={{ transformOrigin: '24px 24px' }}>
            <line x1="26" y1="16" x2="22" y2="32" stroke="rgba(255,255,255,0.75)" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'support':
      // Twin harmonic rings
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="16" stroke="rgba(255,255,255,0.24)" strokeWidth="1" />
          <g className="animate-orbit-slow" style={{ transformOrigin: '24px 24px' }}>
            <path d="M12 24A12 12 0 0 1 36 24" stroke="rgba(255,255,255,0.9)" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="36" cy="24" r="1.8" fill="#fff" />
          </g>
          <path d="M17 24A7 7 0 0 0 31 24" stroke="rgba(255,255,255,0.52)" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="24" cy="24" r="2.2" fill="#ffffff" />
        </svg>
      );
    case 'finance':
      // Balanced golden-ratio ledger diamond
      return (
        <svg {...common}>
          <rect x="11" y="11" width="26" height="26" stroke="rgba(255,255,255,0.22)" strokeWidth="1" transform="rotate(45 24 24)" />
          <g className="animate-orbit-reverse" style={{ transformOrigin: '24px 24px' }}>
            <circle cx="24" cy="24" r="16" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeDasharray="2 5" />
          </g>
          <line x1="16" y1="24" x2="32" y2="24" stroke="rgba(255,255,255,0.86)" strokeWidth="1.2" />
          <line x1="24" y1="12" x2="24" y2="36" stroke="rgba(255,255,255,0.86)" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="3" fill="#000" stroke="#fff" strokeWidth="1.2" />
        </svg>
      );
    case 'operations':
      // Interlocked orbital triad
      return (
        <svg {...common}>
          <g className="animate-orbit-slow" style={{ transformOrigin: '24px 24px' }}>
            <circle cx="24" cy="14" r="6" stroke="rgba(255,255,255,0.75)" strokeWidth="1.15" />
            <circle cx="15.5" cy="29" r="6" stroke="rgba(255,255,255,0.62)" strokeWidth="1.15" />
            <circle cx="32.5" cy="29" r="6" stroke="rgba(255,255,255,0.62)" strokeWidth="1.15" />
          </g>
          <circle cx="24" cy="24" r="2.2" fill="#ffffff" />
        </svg>
      );
    case 'strategy':
      // North star compass vector
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
          <g className="animate-pulse-ring" style={{ transformOrigin: '24px 24px' }}>
            <path d="M24 6L27.2 20.8L42 24L27.2 27.2L24 42L20.8 27.2L6 24L20.8 20.8L24 6Z" stroke="rgba(255,255,255,0.9)" strokeWidth="1.15" fill="rgba(255,255,255,0.06)" />
          </g>
          <circle cx="24" cy="24" r="2" fill="#ffffff" />
        </svg>
      );
  }
};

export const SecuritySymbol: React.FC<SymbolProps & { agentId: SecurityAgentId }> = ({
  agentId,
  size = 44,
  className = '',
}) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    className: `shrink-0 ${className}`,
    'aria-hidden': true as const,
  };

  switch (agentId) {
    case 'sentinel':
      // Data Integrity Shield + Eye Axis
      return (
        <svg {...common}>
          <path d="M24 6L38 11.5V23.5C38 32 32 38.8 24 42C16 38.8 10 32 10 23.5V11.5L24 6Z" stroke="rgba(255,255,255,0.88)" strokeWidth="1.25" fill="rgba(255,255,255,0.04)" />
          <g className="animate-pulse-ring" style={{ transformOrigin: '24px 23px' }}>
            <path d="M15 23C17.8 18.8 20.9 17 24 17C27.1 17 30.2 18.8 33 23C30.2 27.2 27.1 29 24 29C20.9 29 17.8 27.2 15 23Z" stroke="rgba(255,255,255,0.72)" strokeWidth="1.1" />
          </g>
          <circle cx="24" cy="23" r="2.6" fill="#ffffff" />
        </svg>
      );
    case 'aegis':
      // Threat Hunter Crosshair Hexagon
      return (
        <svg {...common}>
          <polygon points="24,6 39,14.5 39,33.5 24,42 9,33.5 9,14.5" stroke="rgba(255,255,255,0.85)" strokeWidth="1.2" />
          <g className="animate-orbit-slow" style={{ transformOrigin: '24px 24px' }}>
            <circle cx="24" cy="24" r="11" stroke="rgba(255,255,255,0.4)" strokeWidth="1" strokeDasharray="3 3" />
          </g>
          <path d="M16 24H32M24 16V32" stroke="rgba(255,255,255,0.78)" strokeWidth="1.1" />
          <circle cx="24" cy="24" r="2.5" fill="#fff" />
        </svg>
      );
    case 'cipher':
      // Cryptographic Keyhole Rings
      return (
        <svg {...common}>
          <g className="animate-orbit-reverse" style={{ transformOrigin: '24px 24px' }}>
            <rect x="11" y="11" width="26" height="26" rx="13" stroke="rgba(255,255,255,0.35)" strokeWidth="1" strokeDasharray="6 4" />
          </g>
          <rect x="15" y="21" width="18" height="14" rx="2.5" stroke="rgba(255,255,255,0.9)" strokeWidth="1.25" />
          <path d="M19 21V17C19 14.2 21.2 12 24 12C26.8 12 29 14.2 29 17V21" stroke="rgba(255,255,255,0.78)" strokeWidth="1.25" />
          <circle cx="24" cy="28" r="2" fill="#fff" />
        </svg>
      );
    case 'veritas':
      // Audit Equilibrium Scale Star
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="17" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
          <path d="M13 24L20.5 31.5L35 16.5" stroke="rgba(255,255,255,0.9)" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
          <g className="animate-orbit-slow" style={{ transformOrigin: '24px 24px' }}>
            <circle cx="24" cy="7" r="1.8" fill="#fff" />
          </g>
        </svg>
      );
  }
};

export const CommandCoreSymbol: React.FC<{ size?: number }> = ({ size = 88 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
    <circle cx="50" cy="50" r="46" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
    <g className="animate-orbit-slow" style={{ transformOrigin: '50px 50px' }}>
      <circle cx="50" cy="50" r="39" stroke="rgba(255,255,255,0.26)" strokeWidth="1" strokeDasharray="4 6" />
      <circle cx="50" cy="11" r="2.2" fill="#fff" />
      <circle cx="50" cy="89" r="1.6" fill="rgba(255,255,255,0.7)" />
    </g>
    <g className="animate-orbit-reverse" style={{ transformOrigin: '50px 50px' }}>
      <ellipse cx="50" cy="50" rx="28" ry="12" stroke="rgba(255,255,255,0.34)" strokeWidth="1" />
      <ellipse cx="50" cy="50" rx="12" ry="28" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
    </g>
    <path
      d="M50 30L53.5 46.5L70 50L53.5 53.5L50 70L46.5 53.5L30 50L46.5 46.5L50 30Z"
      fill="rgba(255,255,255,0.92)"
    />
  </svg>
);
