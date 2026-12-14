import React from 'react';
import { cn } from '../utils/cn';

export default function BrandLogo({
  variant = 'light',
  size = 'md',
  showSubtitle = false,
  className = '',
}) {
  const isDarkSurface = variant === 'dark';
  const imgSrc = isDarkSurface ? '/logo-mark-light.png' : '/logo-mark.png';

  const dims =
    size === 'lg'
      ? { icon: 'w-11 h-11', text: 'text-2xl', sub: 'text-[10px]' }
      : size === 'sm'
        ? { icon: 'w-8 h-8', text: 'text-lg', sub: 'text-[9px]' }
        : { icon: 'w-9 h-9', text: 'text-xl', sub: 'text-[10px]' };

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none group', className)}>
      <img
        src={imgSrc}
        alt="ZIESS logo"
        className={cn(
          dims.icon,
          'object-contain shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3'
        )}
      />
      <span className="leading-none flex flex-col">
        <span
          className={cn(
            'font-display font-bold tracking-tight',
            dims.text,
            isDarkSurface ? 'text-[#FFFBF5]' : 'text-[#191817]'
          )}
        >
          ZIESS
        </span>
        {showSubtitle && (
          <span
            className={cn(
              'font-mono tracking-[0.14em] uppercase mt-0.5',
              dims.sub,
              isDarkSurface ? 'text-[#FFC53D]/85' : 'text-[#9A948C]'
            )}
          >
            AI Photo Studio
          </span>
        )}
      </span>
    </span>
  );
}
