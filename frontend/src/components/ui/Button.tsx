import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'navy' | 'secondary' | 'outline-light' | 'ghost';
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
    'inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-all duration-150 ease-out whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2EC4B6]';

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-10 px-4 text-sm',
    md: 'h-11 px-5 text-sm',
    lg: 'h-12 px-6 text-base',
  };

  // Contrast rule: Deep Navy (#1A2A4A) text on Teal Mint (#2EC4B6), White text on Deep Navy (#1A2A4A)
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#2EC4B6] text-[#1A2A4A] hover:bg-[#27B2A5] shadow-sm hover:shadow',
    navy:
      'bg-[#1A2A4A] text-white hover:bg-[#253A63] shadow-sm',
    secondary:
      'bg-white text-[#1A2A4A] border border-[#D9DEE5] hover:bg-[#F7F8FA] hover:border-[#BFC7D2]',
    'outline-light':
      'bg-white/10 text-white border border-white/25 hover:bg-white/16 hover:border-white/40',
    ghost:
      'bg-transparent text-[#1A2A4A] hover:bg-[#1A2A4A]/5',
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
