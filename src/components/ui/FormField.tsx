import React from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  optionalTag?: boolean;
  helperText?: string;
  error?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  required,
  optionalTag,
  helperText,
  error,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-[#172033]">
          {label}
          {required && (
            <span className="ml-1 text-[#D64545]" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {optionalTag && <span className="text-xs text-[#667085]">Optional</span>}
      </div>
      {children}
      {helperText && !error && (
        <p className="text-xs text-[#667085] leading-relaxed">{helperText}</p>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-[#D64545] animate-feedback-in">
          {error}
        </p>
      )}
    </div>
  );
}
