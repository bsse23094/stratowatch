import React from 'react';
import { Header } from './Header';

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#06101f] text-[#e8eef7]">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        {children}
      </div>
    </div>
  );
}
