import { useId, type InputHTMLAttributes, type Ref } from 'react';
import type { LucideIcon } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  error?: string;
  label?: string;
  ref?: Ref<HTMLInputElement>;
}

export const Input = ({ icon: Icon, error, label, id, className = '', ...props }: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-content-main mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className={`absolute z-10 left-3 top-1/2 -translate-y-1/2 h-5 w-5 ${error ? 'text-red' : 'text-content-dop'}`}
          />
        )}
        <input
          id={inputId}
          aria-invalid={!!error}
          className={`w-full h-[46px] rounded-full border-2 outline-none text-content-main
            placeholder:text-content-dop transition-colors duration-200 ${Icon ? 'pl-10 pr-6' : 'px-4'}
            ${error ? 'border-red focus:border-red' : 'border-gray-300 focus:border-purple-main'} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-sm text-red">{error}</p>}
    </div>
  );
};
