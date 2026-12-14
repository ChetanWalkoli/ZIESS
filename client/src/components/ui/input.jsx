import React from 'react';
import { cn } from '../../utils/cn';

export const Input = React.forwardRef(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full h-11 px-4 rounded-xl bg-white border border-[#EDE6DA] text-sm text-[#191817] placeholder:text-[#9A948C] focus:outline-none focus:border-[#FF5C28] focus:ring-4 focus:ring-[#FF5C28]/15 transition-all duration-200',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';
