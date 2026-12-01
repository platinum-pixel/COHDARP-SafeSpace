import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'navy' | 'blue' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174EA6]';

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-9 px-3.5 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
  };

  // Safety Yellow (#F5B800) uses Deep Navy (#0B1F45) text for 9.3:1 AAA contrast
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#F5B800] text-[#0B1F45] font-semibold hover:bg-[#E7AD00] shadow-[0_1px_2px_rgba(11,31,69,0.08)] hover:shadow-[0_4px_12px_rgba(245,184,0,0.24)]',
    navy:
      'bg-[#0B1F45] text-white font-semibold hover:bg-[#132E63] shadow-[0_1px_2px_rgba(11,31,69,0.12)] hover:shadow-[0_4px_12px_rgba(11,31,69,0.2)]',
    blue:
      'bg-[#174EA6] text-white font-semibold hover:bg-[#144493] shadow-[0_1px_2px_rgba(23,78,166,0.12)] hover:shadow-[0_4px_12px_rgba(23,78,166,0.22)]',
    secondary:
      'bg-white text-[#172033] border border-[#E5E9F0] hover:bg-[#F5F7FA] hover:border-[#CFD7E3] shadow-[0_1px_2px_rgba(11,31,69,0.03)]',
    ghost:
      'bg-transparent text-[#172033] hover:bg-[#F5F7FA] hover:translate-y-0',
  };

  return (
    <button
      type={type}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
