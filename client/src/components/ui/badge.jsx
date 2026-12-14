import React from 'react';
import { cn } from '../../utils/cn';

const tones = {
  neutral: 'bg-[#FFF3E6] text-[#5A5650] border-[#EDE6DA]',
  accent: 'bg-[#FFC53D] text-[#191817] border-[#F3B626]',
  orange: 'bg-[#FFF1E8] text-[#FF5C28] border-[#FFD3BE]',
  success: 'bg-[#E9F9F1] text-[#128658] border-[#BCEAD5]',
  warning: 'bg-[#FFF7DC] text-[#A16207] border-[#FDE68A]',
  pink: 'bg-[#FFF0F5] text-[#D63B74] border-[#FCCAD9]',
  danger: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
};

export function Badge({ tone = 'neutral', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-medium rounded-full border',
        tones[tone] || tones.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}
