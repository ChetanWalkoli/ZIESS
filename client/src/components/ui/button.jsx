import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

const variants = {
  primary:
    'bg-[#FF5C28] text-white hover:bg-[#E84A15] border border-transparent shadow-[0_4px_14px_rgba(255,92,40,0.25)] hover:shadow-[0_10px_24px_rgba(255,92,40,0.34)] font-semibold',
  accent:
    'bg-[#1A1A18] text-[#FFFBF5] hover:bg-[#2E2D29] border border-transparent font-semibold',
  secondary:
    'bg-white text-[#191817] hover:bg-[#FFF3E6] border border-[#EDE6DA] hover:border-[#DFD5C5] font-medium',
  ghost:
    'bg-transparent text-[#5A5650] hover:text-[#191817] hover:bg-[#FFF3E6] border border-transparent font-medium',
  danger:
    'bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2] border border-[#FECACA] font-medium',
};

const sizes = {
  sm: 'h-9 px-4 text-xs rounded-full',
  md: 'h-10 px-5 text-sm rounded-full',
  lg: 'h-12 px-7 text-sm rounded-full',
  icon: 'h-9 w-9 p-0 rounded-full',
};

export const Button = React.forwardRef(
  ({ className, variant = 'primary', size = 'md', type = 'button', disabled, children, ...props }, ref) => (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.03, y: variant === 'primary' ? -2 : -1 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'inline-flex items-center justify-center gap-2 transition-colors duration-200 focus:outline-none focus:ring-4 focus:ring-[#FF5C28]/15 disabled:opacity-50 disabled:pointer-events-none select-none',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  )
);
Button.displayName = 'Button';
