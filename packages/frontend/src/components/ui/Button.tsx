import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md';
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: ButtonProps) {
  const base = 'inline-flex items-center justify-center gap-1.5 font-semibold rounded-md transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400/40 disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = { sm: 'px-2.5 py-1.5 text-xs', md: 'px-3.5 py-2 text-sm' };
  const variants = {
    primary: 'bg-cyan-500/90 hover:bg-cyan-400 text-[#04111f] shadow-[0_0_24px_rgba(33,212,253,0.18)]',
    danger: 'bg-red-500/90 hover:bg-red-400 text-white',
    ghost: 'bg-transparent hover:bg-white/7 text-[#9badc4] hover:text-white',
    outline: 'border border-[#2a4364] bg-[#071323]/60 hover:border-cyan-400/70 text-[#a8b8cc] hover:text-cyan-200',
  };

  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
