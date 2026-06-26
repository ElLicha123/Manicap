import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, ...props }, ref) => (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className={cn('h-4 w-4 rounded border-gray-300 text-green-700 focus:ring-green-600', className)}
        {...props}
      />
      {label}
    </label>
  ),
);
Checkbox.displayName = 'Checkbox';
