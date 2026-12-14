import React from 'react';
import { Check } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '../utils/cn';

export default function PricingCard({ pack, discountPercent = 0, loading = false, highlighted = false, onBuy }) {
  const discountedPrice = discountPercent
    ? Math.max(1, Math.round(pack.priceInr * (1 - discountPercent / 100)))
    : pack.priceInr;

  const isDark = highlighted || pack.id === 'creator';

  return (
    <div
      className={cn(
        'rounded-3xl p-7 flex flex-col justify-between studio-card-hover border',
        isDark
          ? 'bg-[#1A1A18] text-[#FFFBF5] border-[#2E2D29] shadow-[0_20px_50px_rgba(25,24,23,0.18)]'
          : 'bg-white text-[#191817] border-[#EDE6DA]'
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-5">
          <h3 className={cn('font-display text-xl font-semibold', isDark ? 'text-[#FFFBF5]' : 'text-[#191817]')}>
            {pack.name}
          </h3>
          {(pack.badge || isDark) && (
            <span
              className={cn(
                'px-3 py-1 rounded-full text-[11px] font-mono font-semibold',
                isDark ? 'bg-[#FFC53D] text-[#191817]' : 'bg-[#FFF3E6] text-[#FF5C28]'
              )}
            >
              {pack.badge || 'Most Popular'}
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-4xl font-bold tracking-tight font-mono">
            ₹{discountedPrice}
          </span>
          {discountPercent > 0 && (
            <span className="text-sm font-mono line-through text-[#9A948C]">
              ₹{pack.priceInr}
            </span>
          )}
          <span className={cn('text-xs', isDark ? 'text-[#B8B1A6]' : 'text-[#9A948C]')}>one-time</span>
        </div>

        <div className={cn('text-xs font-mono mb-6', isDark ? 'text-[#FFC53D]' : 'text-[#5A5650]')}>
          {pack.credits} credits · {pack.perCredit} / credit
        </div>

        <ul className="space-y-3 mb-8">
          {pack.features.map((feat, idx) => (
            <li
              key={idx}
              className={cn(
                'flex items-start gap-2.5 text-sm leading-snug',
                isDark ? 'text-[#E5DFD5]' : 'text-[#5A5650]'
              )}
            >
              <span
                className={cn(
                  'w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                  isDark ? 'bg-[#1DB87A]/20 text-[#1DB87A]' : 'bg-[#E9F9F1] text-[#1DB87A]'
                )}
              >
                <Check className="w-3 h-3" strokeWidth={2.5} />
              </span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <Button
        variant={isDark ? 'primary' : 'secondary'}
        size="lg"
        className="w-full"
        disabled={loading}
        onClick={() => onBuy(pack)}
      >
        {loading ? 'Opening Razorpay...' : `Buy ${pack.credits} credits`}
      </Button>
    </div>
  );
}
