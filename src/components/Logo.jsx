import React from 'react';
import { Link } from 'react-router-dom';

const Logo = ({ size = 'normal', showSubtitle = true, variant = 'auto' }) => {
  const isDark = variant === 'dark';
  const isLight = variant === 'light';

  const titleClass = isDark
    ? 'text-white'
    : isLight
    ? 'text-gray-900'
    : 'text-gray-950 dark:text-white';

  const subtitleClass = isDark
    ? 'text-gray-300'
    : isLight
    ? 'text-gray-500'
    : 'text-gray-500 dark:text-gray-400';

  return (
    <Link to="/" className="flex items-center gap-3 group focus:outline-none select-none" aria-label="Zyra Themes home">
      {/* Dynamic Z Emblem */}
      <div className={`relative flex items-center justify-center transition-transform duration-300 group-hover:scale-105 shrink-0 fx-logo-3d ${
        size === 'small' ? 'w-8 h-8' : size === 'large' ? 'w-12 h-12' : 'w-10 h-10'
      }`}>
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
          <defs>
            <linearGradient id="zGradMain" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="50%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#C084FC" />
            </linearGradient>
          </defs>

          {/* Dynamic Z Mark */}
          <path d="M 18 14 L 84 14 L 84 30 L 42 68 L 84 68 L 84 86 L 16 86 L 16 70 L 58 32 L 18 32 Z" fill="url(#zGradMain)" />
          {/* Inner Accent geometry */}
          <path d="M 58 32 L 84 14 L 84 30 Z" fill="#9333EA" opacity="0.8" />
        </svg>
      </div>

      {/* Brand Text with high-contrast typography */}
      <div className="flex flex-col leading-none">
        <div className="flex flex-col">
          <span className={`font-black tracking-tight transition-colors duration-200 ${titleClass} ${
            size === 'small' ? 'text-lg' : size === 'large' ? 'text-2xl' : 'text-xl'
          }`}>
            ZYRA
          </span>
          <span className={`font-extrabold tracking-[0.25em] ${isDark ? 'text-purple-300' : 'text-purple-600 dark:text-purple-400'} ${
            size === 'small' ? 'text-[11px]' : size === 'large' ? 'text-sm' : 'text-xs'
          }`}>
            THEMES
          </span>
        </div>
        {showSubtitle && (
          <span className={`text-[9.5px] font-bold tracking-wider uppercase mt-0.5 transition-colors duration-200 ${subtitleClass}`}>
            Premium Website Templates
          </span>
        )}
      </div>
    </Link>
  );
};

export default Logo;
