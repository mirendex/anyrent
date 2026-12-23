import type { ButtonHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { BUTTON_BASE, BUTTON_SIZES, BUTTON_VARIANTS } from './buttonStyles';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof BUTTON_VARIANTS;
  size?: keyof typeof BUTTON_SIZES;
  icon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  fullWidth = false,
  disabled,
  type = 'button',
  className = '',
  ...props
}: ButtonProps) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`${BUTTON_BASE} disabled:opacity-70 disabled:cursor-not-allowed
      ${BUTTON_SIZES[size]} ${BUTTON_VARIANTS[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
    {...props}
  >
    {loading ? (
      <span className="animate-spin rounded-full h-5 w-5 border-2 border-current border-b-transparent" />
    ) : (
      <>
        {Icon && <Icon className="h-5 w-5" />}
        {children}
      </>
    )}
  </button>
);
