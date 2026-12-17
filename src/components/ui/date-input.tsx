import React from 'react';
import { cn } from '@/lib/utils';

interface DateInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
}

const formatDateInput = (input: string) => {
  const numbers = input.replace(/\D/g, '').substring(0, 8);
  let formatted = '';
  for (let index = 0; index < numbers.length; index++) {
    if (index === 2 || index === 4) formatted += '/';
    formatted += numbers[index];
  }
  return formatted;
};

const isPlausibleDateInput = (input: string) => {
  const numbers = input.replace(/\D/g, '');
  if (numbers.length >= 2) {
    const day = Number(numbers.substring(0, 2));
    if (day > 31 || day === 0) return false;
  }
  if (numbers.length >= 4) {
    const month = Number(numbers.substring(2, 4));
    if (month > 12 || month === 0) return false;
  }
  if (numbers.length === 8) {
    const year = Number(numbers.substring(4, 8));
    if (year < 1900 || year > new Date().getFullYear()) return false;
  }
  return true;
};

const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(
  ({ className, value = '', onChange, ...props }, ref) => {
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.target.value;
      const isDeletion = nextValue.length < value.length;
      if (!isDeletion && !isPlausibleDateInput(nextValue)) return;
      onChange?.(formatDateInput(nextValue));
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      if ([8, 9, 27, 13, 46, 37, 38, 39, 40].includes(event.keyCode)) return;
      const currentNumbers = value.replace(/\D/g, '');
      if (currentNumbers.length >= 8 && ![8, 46].includes(event.keyCode)) {
        event.preventDefault();
        return;
      }
      if ((event.shiftKey || (event.keyCode < 48 || event.keyCode > 57)) && (event.keyCode < 96 || event.keyCode > 105)) {
        event.preventDefault();
      }
    };

    return (
      <input
        {...props}
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="bday"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="dd/mm/yyyy"
        maxLength={10}
        className={cn(
          'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
          className
        )}
      />
    );
  }
);

DateInput.displayName = 'DateInput';

export { DateInput };
