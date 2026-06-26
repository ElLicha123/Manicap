import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toast } from 'sonner';
import { ApiError } from './client';

interface ZodIssue {
  path: (string | number)[];
  message: string;
}

/**
 * Mapea un error de la API a un formulario: si trae issues de validacion (Zod),
 * los asigna a los campos correspondientes; el resto va a un toast.
 */
export function handleFormError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): void {
  if (error instanceof ApiError && Array.isArray(error.details)) {
    let appliedToField = false;
    for (const issue of error.details as ZodIssue[]) {
      const field = issue.path?.[0];
      if (typeof field === 'string') {
        setError(field as Path<T>, { type: 'server', message: issue.message });
        appliedToField = true;
      }
    }
    if (appliedToField) return;
  }
  toast.error(error instanceof Error ? error.message : 'Ocurrio un error');
}
