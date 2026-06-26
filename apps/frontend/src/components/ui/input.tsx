import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900',
      'placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-1 focus:ring-green-600',
      'disabled:cursor-not-allowed disabled:bg-gray-50',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';
