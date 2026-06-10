'use client';

import * as React from 'react';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export interface PasswordInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type'
> {
  label?: string;
  error?: string;
  helperText?: string;
  labelClassName?: string;
  helperTextClassName?: string;
}

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      labelClassName,
      helperTextClassName,
      id,
      disabled,
      ...props
    },
    ref,
  ) => {
    const reactId = React.useId();
    const inputId = id ?? reactId;
    const [isVisible, setIsVisible] = React.useState(false);

    return (
      <div className="w-full space-y-2">
        {label && (
          <Label htmlFor={inputId} className={cn('text-foreground block', labelClassName)}>
            {label}
          </Label>
        )}

        <div className="relative">
          <input
            id={inputId}
            ref={ref}
            type={isVisible ? 'text' : 'password'}
            disabled={disabled}
            className={cn(
              'flex h-11 w-full rounded-lg border bg-background px-4 py-2 pr-11 text-sm',
              'transition-all duration-200',
              'placeholder:text-muted-foreground',
              'focus:outline-none focus:ring-2 focus:ring-offset-0',
              'disabled:cursor-not-allowed disabled:opacity-50',
              error
                ? 'border-[#F32613] focus:ring-[#F32613]/20 focus:border-[#F32613]'
                : 'border-input focus:ring-[#483E8C]/20 focus:border-[#483E8C] hover:border-[#1730C0]/50',
              className,
            )}
            {...props}
          />

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => setIsVisible((v) => !v)}
            disabled={disabled}
            aria-label={isVisible ? 'Ocultar contrasena' : 'Mostrar contrasena'}
            aria-pressed={isVisible}
          >
            {isVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>
        </div>

        {error && (
          <p className="text-xs font-medium flex items-center gap-1" style={{ color: '#F32613' }}>
            <AlertCircle className="size-3.5" />
            {error}
          </p>
        )}

        {helperText && !error && (
          <p className={cn('text-xs text-muted-foreground', helperTextClassName)}>{helperText}</p>
        )}
      </div>
    );
  },
);

PasswordInput.displayName = 'PasswordInput';

export { PasswordInput };
