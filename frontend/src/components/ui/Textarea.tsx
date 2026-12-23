import { useId, type Ref, type TextareaHTMLAttributes } from 'react';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  label?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

export const Textarea = ({ error, label, id, className = '', rows = 4, ...props }: TextareaProps) => {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-medium text-content-main mb-1">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={!!error}
        className={`block w-full px-4 py-3 rounded-3xl border-2 outline-none resize-y text-content-main
          placeholder:text-content-dop transition-colors duration-200
          ${error ? 'border-red focus:border-red' : 'border-gray-300 focus:border-purple-main'} ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red">{error}</p>}
    </div>
  );
};
