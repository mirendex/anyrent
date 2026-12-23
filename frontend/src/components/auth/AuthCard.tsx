import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface AuthCardProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  children: ReactNode;
}

/** Centered block of the login, registration and password reset pages. */
export const AuthCard = ({ title, subtitle, onBack, children }: AuthCardProps) => (
  <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-background">
    <div className="bg-white p-6 sm:p-8 rounded-[30px] shadow-lg w-full max-w-md">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-content-dop hover:text-purple-main transition-colors mb-6"
        >
          <ArrowLeft className="h-5 w-5" />
          Back
        </button>
      )}
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold mb-2 text-content-main">{title}</h1>
        {subtitle && <p className="text-gray-500 text-sm">{subtitle}</p>}
      </div>
      {children}
    </div>
  </div>
);
