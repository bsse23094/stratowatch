import React from 'react';

export function Card({ title, children, className = '', actions }: {
  title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode;
}) {
  return (
    <section className={`bg-[#081423]/68 border border-white/[0.08] rounded-lg overflow-hidden shadow-[0_20px_70px_rgba(0,0,0,0.28)] backdrop-blur-xl ring-1 ring-cyan-200/[0.03] ${className}`}>
      {title && (
        <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-white/[0.07] bg-white/[0.025]">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9badc4]">{title}</h3>
          {actions}
        </div>
      )}
      <div className="p-3.5">{children}</div>
    </section>
  );
}
