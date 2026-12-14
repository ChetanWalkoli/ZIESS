import React from 'react';
import { Link } from 'react-router-dom';
import { Coins, Plus } from 'lucide-react';
import { useCreditStore } from '../store/creditStore';

export default function CreditWidget({ compact = false, transparent = false }) {
  const { credits, plan } = useCreditStore();
  const isLow = credits <= 2;

  return (
    <Link
      to="/pricing"
      className={`inline-flex items-center gap-2 h-9 px-3 rounded-full border transition-all duration-200 hover:-translate-y-0.5 ${
        isLow
          ? transparent
            ? 'bg-[#DC2626]/25 border-[#FCA5A5]/50 text-[#FEE2E2] animate-pulse backdrop-blur-md'
            : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#DC2626] animate-pulse'
          : transparent
            ? 'bg-white/[0.1] border-white/[0.18] hover:border-[#FFC53D]/70 text-[#FFFBF5] backdrop-blur-md'
            : 'bg-white border-[#EDE6DA] hover:border-[#FFC53D] text-[#191817] shadow-sm'
      }`}
      title="View credit balance & top up"
    >
      <span className="w-5 h-5 rounded-full bg-[#FFC53D] flex items-center justify-center shrink-0">
        <Coins className="w-3 h-3 text-[#191817]" strokeWidth={2} />
      </span>
      <span className="font-mono text-xs font-semibold tabular-nums">{credits}</span>
      {!compact && (
        <span className={`text-xs ${transparent ? 'text-[#FFFBF5]/75' : 'text-[#5A5650]'}`}>
          credits
        </span>
      )}
      {!compact && plan !== 'free' && (
        <span
          className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-full ${
            transparent ? 'bg-[#FFC53D] text-[#191817] font-semibold' : 'bg-[#1A1A18] text-[#FFC53D]'
          }`}
        >
          {plan}
        </span>
      )}
      <Plus className={`w-3.5 h-3.5 ${transparent ? 'text-[#FFFBF5]/70' : 'text-[#9A948C]'}`} strokeWidth={2} />
    </Link>
  );
}
