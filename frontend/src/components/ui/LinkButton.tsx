import { Link, type LinkProps } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { BUTTON_BASE, BUTTON_SIZES, BUTTON_VARIANTS } from './buttonStyles';

interface LinkButtonProps extends LinkProps {
  variant?: keyof typeof BUTTON_VARIANTS;
  icon?: LucideIcon;
}

/** Link that looks like a `Button`. */
export const LinkButton = ({
  variant = 'primary',
  icon: Icon,
  className = '',
  children,
  ...props
}: LinkButtonProps) => (
  <Link className={`${BUTTON_BASE} ${BUTTON_SIZES.md} ${BUTTON_VARIANTS[variant]} ${className}`} {...props}>
    {Icon && <Icon className="h-5 w-5" />}
    {children}
  </Link>
);
