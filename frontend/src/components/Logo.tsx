import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ className = '', size = 'md', showText = true }) => {
  const iconHeight = size === 'sm' ? 'h-6' : size === 'lg' ? 'h-9' : 'h-7';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/logo.png"
        alt="BillStream Logo"
        className={`${iconHeight} w-auto object-contain shrink-0`}
      />
      {showText && (
        <span className={`font-heading font-bold ${textSize} tracking-tight text-white`}>
          BillStream
        </span>
      )}
    </div>
  );
};

export default Logo;
