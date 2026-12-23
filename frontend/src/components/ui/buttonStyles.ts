/** Look of `Button` and `LinkButton`. */
export const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-all duration-200';

export const BUTTON_SIZES = {
  sm: 'px-4 h-9 text-sm',
  md: 'px-6 h-[46px]',
};

export const BUTTON_VARIANTS = {
  primary: 'bg-purple-main hover:bg-purple-dark text-white',
  outline: 'border-2 border-purple-main text-purple-main hover:bg-purple-main hover:text-white',
  ghost: 'bg-transparent hover:bg-gray-100 text-gray-600 hover:text-gray-900',
  danger: 'bg-red hover:bg-red-700 text-white',
  dangerSoft: 'bg-red/10 hover:bg-red/20 text-red-dark',
};
