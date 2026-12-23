import { Loader2 } from 'lucide-react';

/** Loading indicator in the middle of its container. */
export const Spinner = ({ className = 'min-h-[300px]' }: { className?: string }) => (
  <div className={`flex items-center justify-center ${className}`} role="status" aria-label="Loading">
    <Loader2 className="w-10 h-10 text-purple-main animate-spin" />
  </div>
);
