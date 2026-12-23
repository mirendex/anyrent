import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '../ui/Input';

interface PasswordInputProps extends Omit<ComponentProps<typeof Input>, 'type' | 'icon' | 'className'> {
  /** The button is positioned under the label. */
  label: string;
}

/** Password field with a button that shows the typed text. */
export const PasswordInput = (props: PasswordInputProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input type={isVisible ? 'text' : 'password'} className="pr-12" {...props} />
      <button
        type="button"
        onClick={() => setIsVisible(!isVisible)}
        className="absolute top-9 right-4 text-gray-400 hover:text-gray-600"
        aria-label={isVisible ? 'Hide password' : 'Show password'}
      >
        <Icon size={20} />
      </button>
    </div>
  );
};
