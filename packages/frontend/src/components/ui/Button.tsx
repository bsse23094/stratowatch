import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md';
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: ButtonProps) {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-sm transition-colors focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed';
  const sizes = { sm: 'px-3 py-1.5 text-xs tracking-wide', md: 'px-5 py-2.5 text-sm tracking-wide' };
  const variants = {
    primary: 'bg-[var(--primary)] text-[var(--bg)] hover:opacity-85 shadow-sm',
    danger: 'bg-[var(--critical)] text-white hover:opacity-85 shadow-sm',
    ghost: 'bg-transparent hover:bg-[var(--surface-soft)] text-[var(--text)]',
    outline: 'border border-[var(--border)] bg-transparent hover:border-[var(--primary)] text-[var(--text)]',
  };

  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
