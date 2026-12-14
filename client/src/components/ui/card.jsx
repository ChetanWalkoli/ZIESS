import React from 'react';
import { cn } from '../../utils/cn';

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn('rounded-2xl bg-white border border-[#EDE6DA]', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }) {
  return <div className={cn('px-6 pt-6 pb-3', className)}>{children}</div>;
}

export function CardTitle({ className, children }) {
  return <h3 className={cn('text-base font-semibold text-[#191817]', className)}>{children}</h3>;
}

export function CardContent({ className, children }) {
  return <div className={cn('px-6 pb-6', className)}>{children}</div>;
}
