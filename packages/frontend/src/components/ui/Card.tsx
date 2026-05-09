import React from 'react';

export function Card({ title, children, className = '', actions }: {
  title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode;
}) {
  return (
    <div className={`bg-[#0d1f3c] border border-[#1e3a5f] rounded-lg overflow-hidden ${className}`}>
      {title && (
        <div className="flex justify-between items-center px-3 py-2 border-b border-[#1e3a5f] bg-[#0a1628]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8892a4]">{title}</h3>
          {actions}
        </div>
      )}
      <div className="p-3">{children}</div>
    </div>
  );
}
