import React from 'react';
import Sidebar, { MobileBottomNav } from './Sidebar';

export default function StudioLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#FFFBF5] text-[#191817] flex pb-16 md:pb-0">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <main className="flex-1 min-w-0 flex flex-col bg-[#FFFBF5]">{children}</main>
      <MobileBottomNav />
    </div>
  );
}
