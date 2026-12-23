import type { ReactNode } from 'react';
import { CheckCircle } from 'lucide-react';

export const SuccessMessage = ({ children }: { children: ReactNode }) => (
  <p
    role="status"
    className="flex items-start gap-2 rounded-2xl bg-green-50 px-4 py-3 text-sm text-green-dark"
  >
    <CheckCircle className="h-5 w-5 flex-shrink-0" />
    {children}
  </p>
);
