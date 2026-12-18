import React from 'react';

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 28, showWordmark = true, className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M16 2.5L27 6.8V15.4C27 22.1 22.3 27.9 16 29.5C9.7 27.9 5 22.1 5 15.4V6.8L16 2.5Z"
          stroke="#3B82F6"
          strokeWidth="1.75"
          fill="rgba(37, 99, 235, 0.14)"
        />
        <path
          d="M9.5 16C11.4 12.8 13.6 11.4 16 11.4C18.4 11.4 20.6 12.8 22.5 16C20.6 19.2 18.4 20.6 16 20.6C13.6 20.6 11.4 19.2 9.5 16Z"
          stroke="#38BDF8"
          strokeWidth="1.6"
        />
        <circle cx="16" cy="16" r="2.2" fill="#60A5FA" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-semibold tracking-tight text-slate-50">
          TrustVision <span className="text-blue-400">AI</span>
        </span>
      )}
    </span>
  );
};
