import React from 'react';

export function Loader({ label = 'Getting your studio ready...' }) {
  return (
    <div className="w-full max-w-md mx-auto py-10 px-4 space-y-4">
      <div className="h-40 w-full rounded-2xl skeleton-shimmer border border-[#EDE6DA]" />
      <div className="space-y-2">
        <div className="h-3.5 w-2/3 rounded-full skeleton-shimmer" />
        <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
      </div>
      <div className="text-center text-xs font-mono text-[#9A948C] pt-1">{label}</div>
    </div>
  );
}
export default Loader;
