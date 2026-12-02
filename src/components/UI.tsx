import React, { ReactNode } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'orange' | 'outline';
  size?: 'sm' | 'md' | 'lg';
};

export function Button({ 
  variant = 'primary', 
  size = 'md', 
  className, 
  children, 
  ...props 
}: ButtonProps) {
  const variants = {
    primary: 'bg-primary-blue text-white hover:bg-primary-blue/90 shadow-lg shadow-primary-blue/20',
    secondary: 'bg-secondary-blue text-white hover:bg-secondary-blue/90 shadow-lg shadow-secondary-blue/10',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/20',
    ghost: 'bg-transparent text-primary-dark hover:bg-primary-dark/5',
    orange: 'bg-alert-orange text-white hover:bg-alert-orange/90 shadow-lg shadow-alert-orange/20',
    outline: 'border-2 border-primary-blue text-primary-blue hover:bg-primary-blue/5',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg font-bold',
  };

  return (
    <button
      className={cn(
        'rounded-xl transition-smooth active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 font-bold',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('bg-card-bg rounded-2xl p-6 card-shadow border border-slate-200 transition-smooth', className)}>
      {children}
    </div>
  );
}

export function Input({ label, error, ...props }: { label?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <label className="text-xs font-bold text-primary-dark/60 uppercase tracking-wider ml-1">{label}</label>}
      <input
        className={cn(
          'bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 transition-smooth text-text-main',
          error && 'border-red-500 focus:border-red-500',
          props.className
        )}
        {...props}
      />
      {error && <span className="text-xs text-red-500 ml-1">{error}</span>}
    </div>
  );
}
