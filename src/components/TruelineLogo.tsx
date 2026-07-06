import React, { useState, useEffect } from 'react';

interface LogoProps {
  className?: string;
  iconSize?: number;
  showText?: boolean;
  onClick?: () => void;
}

export const TruelineIcon: React.FC<{ size?: number; className?: string }> = ({ size = 40, className = "" }) => {
  return (
    <div 
      className={`rounded-2xl flex items-center justify-center overflow-hidden shrink-0 shadow-lg shadow-amber-500/15 transition-transform group-hover:scale-105 ${className}`}
      style={{ width: size, height: size, backgroundColor: '#FCC419' }}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full p-1"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer Circular Frame */}
        <circle cx="50" cy="50" r="30" stroke="#111111" strokeWidth="5.5" />
        
        {/* Horizontal Bar of T extending slightly through the circle on the right */}
        <path 
          d="M 33 35.5 L 68 35.5" 
          stroke="#111111" 
          strokeWidth="8" 
          strokeLinecap="round"
        />
        
        {/* Vertical Stem of T - slanted slightly to the right */}
        <path 
          d="M 47.5 35.5 L 43.5 65.5" 
          stroke="#111111" 
          strokeWidth="8" 
          strokeLinecap="round"
        />

        {/* Stylized S curve wrapping around the T stem perfectly */}
        <path 
          d="M 64 35.5 C 69 44, 66 52, 51 55 C 38 57.5, 37 68.5, 47.5 71.5 C 57.5 74.5, 63.5 69.5, 62 61" 
          stroke="#111111" 
          strokeWidth="8" 
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* TM superscript outside the top right of the circle */}
        <text 
          x="75" 
          y="29" 
          fill="#111111" 
          fontSize="7" 
          fontWeight="900" 
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          TM
        </text>
      </svg>
    </div>
  );
};

export const TruelineLogo: React.FC<LogoProps> = ({ 
  className = "", 
  iconSize = 40, 
  showText = true,
  onClick
}) => {
  const [imgError, setImgError] = useState(false);
  const [logoSrc, setLogoSrc] = useState('/logo.png');

  useEffect(() => {
    // Add a short cache-busting query so browsers fetch the newly added logo.
    setLogoSrc(`/logo.png?v=${Date.now()}`);
  }, []);
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div 
      className={`flex items-center gap-3.5 group ${className}`}
      onClick={onClick}
    >
      {/* Prefer a user-provided logo placed at public/logo.png. If missing or fails, fall back to SVG icon. */}

      {!imgError ? (
        <img
          src={logoSrc}
          alt="Trueline Solution Logo"
          width={iconSize}
          height={iconSize}
          className="rounded-2xl object-contain shadow-lg transition-transform group-hover:scale-105"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgError(true)}
        />
      ) : (
        <TruelineIcon size={iconSize} />
      )}

      {showText && (
        <div className="flex flex-col justify-center -space-y-1">
          <span className="text-xl font-black tracking-tight text-foreground group-hover:text-indigo-600 transition-colors" style={{ fontFamily: 'system-ui, sans-serif' }}>
            Trueline
          </span>
          <span className="text-[10px] font-black tracking-[0.35em] text-indigo-500 dark:text-indigo-400 uppercase">
            Solution
          </span>
        </div>
      )}
    </div>
  );
};
