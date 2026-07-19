import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
}

const variantStyles: Record<string, string> = {
  primary: "bg-brand-primary border border-revenue-green text-white hover:shadow-[0_0_20px_rgba(0,214,143,0.2)] active:scale-95",
  secondary: "bg-transparent border border-brand-border text-text-primary hover:border-text-secondary hover:text-white",
  ghost: "text-text-secondary hover:text-white hover:bg-brand-surface border border-transparent",
  danger: "bg-error-coral text-white hover:bg-error-coral/90 border border-error-coral",
  success: "bg-revenue-green text-brand-app font-semibold hover:bg-revenue-green/90 border border-revenue-green",
};

const sizeStyles: Record<string, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  return (
    <button
      className={`
        inline-flex items-center justify-center gap-2 rounded-btn font-medium
        transition-all duration-200 focus:outline-none cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none
        ${variantStyles[variant]} ${sizeStyles[size]} ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
