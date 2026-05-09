import React from 'react';

export function Card({ title, children, className = '', actions }: {
  title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode;
}) {
  return (
    <section className={`bg-[#0b1728]/92 border border-[#213753]/80 rounded-lg overflow-hidden shadow-[0_18px_55px_rgba(0,0,0,0.22)] backdrop-blur ${className}`}>
      {title && (
        <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-[#213753]/80 bg-[#081527]/90">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9badc4]">{title}</h3>
          {actions}
        </div>
      )}
      <div className="p-3.5">{children}</div>
    </section>
  );
}
