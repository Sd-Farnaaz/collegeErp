import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

interface FieldWrapperProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  htmlFor?: string;
}

const baseFieldClass =
  'w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-slate-400 transition-colors duration-150 focus:border-secondary focus:ring-2 focus:ring-secondary/15 focus:outline-none disabled:bg-ivory disabled:text-muted disabled:cursor-not-allowed';

function FieldLabel({ label, required, htmlFor }: Pick<FieldWrapperProps, 'label' | 'required' | 'htmlFor'>) {
  if (!label) return null;
  return (
    <label htmlFor={htmlFor} className="block text-xs font-medium text-ink mb-1.5">
      {label}
      {required && <span className="text-danger ml-0.5">*</span>}
    </label>
  );
}

function FieldMessage({ error, hint }: Pick<FieldWrapperProps, 'error' | 'hint'>) {
  if (error) return <p className="mt-1 text-xs text-danger">{error}</p>;
  if (hint) return <p className="mt-1 text-xs text-muted">{hint}</p>;
  return null;
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldWrapperProps>(
  ({ label, error, hint, required, className, id, ...props }, ref) => (
    <div className="w-full">
      <FieldLabel label={label} required={required} htmlFor={id} />
      <input
        ref={ref}
        id={id}
        className={cn(baseFieldClass, 'h-9.5', error && 'border-danger focus:border-danger focus:ring-danger/15', className)}
        {...props}
      />
      <FieldMessage error={error} hint={hint} />
    </div>
  ),
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldWrapperProps>(
  ({ label, error, hint, required, className, id, children, ...props }, ref) => (
    <div className="w-full">
      <FieldLabel label={label} required={required} htmlFor={id} />
      <select
        ref={ref}
        id={id}
        className={cn(baseFieldClass, 'h-9.5 pr-8', error && 'border-danger focus:border-danger focus:ring-danger/15', className)}
        {...props}
      >
        {children}
      </select>
      <FieldMessage error={error} hint={hint} />
    </div>
  ),
);
Select.displayName = 'Select';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrapperProps>(
  ({ label, error, hint, required, className, id, rows = 3, ...props }, ref) => (
    <div className="w-full">
      <FieldLabel label={label} required={required} htmlFor={id} />
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        className={cn(baseFieldClass, 'resize-y min-h-[80px]', error && 'border-danger focus:border-danger focus:ring-danger/15', className)}
        {...props}
      />
      <FieldMessage error={error} hint={hint} />
    </div>
  ),
);
Textarea.displayName = 'Textarea';
