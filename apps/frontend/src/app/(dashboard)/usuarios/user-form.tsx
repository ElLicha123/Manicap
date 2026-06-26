'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import type { CreateUserInput, UpdateUserInput } from '@manicap/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field-error';
import { handleFormError } from '@/lib/api/handle-error';
import { usuariosHooks, useRoleOptions, type UserRow } from './usuarios.api';

interface UserFormValues {
  email: string;
  password?: string;
  fullName: string;
  isActive: boolean;
  roleIds: string[];
}

// La contrasena es obligatoria al crear y opcional al editar (se deja vacia para no cambiarla).
function userFormSchema(isEdit: boolean) {
  return z
    .object({
      email: z.string().email(),
      password: z.string().optional(),
      fullName: z.string().min(1, 'El nombre es requerido'),
      isActive: z.boolean(),
      roleIds: z.array(z.string()),
    })
    .superRefine((v, ctx) => {
      const len = v.password?.length ?? 0;
      if (!isEdit && len < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['password'],
          message: 'La contrasena debe tener al menos 8 caracteres',
        });
      } else if (isEdit && len > 0 && len < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['password'],
          message: 'Minimo 8 caracteres',
        });
      }
    });
}

export function UserForm({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: UserRow | null;
}) {
  const isEdit = !!user;
  const roleOptions = useRoleOptions();
  const create = usuariosHooks.useCreate();
  const update = usuariosHooks.useUpdate();

  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema(isEdit)),
    defaultValues: user
      ? {
          email: user.email,
          password: '',
          fullName: user.fullName,
          isActive: user.isActive,
          roleIds: user.roles.map((r) => r.role.id),
        }
      : { email: '', password: '', fullName: '', isActive: true, roleIds: [] },
  });

  const selected = watch('roleIds') ?? [];
  const toggle = (id: string) => {
    setValue(
      'roleIds',
      selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
      { shouldDirty: true },
    );
  };

  const onSubmit = async (values: UserFormValues) => {
    const payload: Record<string, unknown> = { ...values };
    if (!payload.password) delete payload.password;
    try {
      if (isEdit) {
        await update.mutateAsync({ id: user.id, data: payload as UpdateUserInput });
        toast.success('Usuario actualizado');
      } else {
        await create.mutateAsync(payload as CreateUserInput);
        toast.success('Usuario creado');
      }
      onClose();
    } catch (err) {
      handleFormError(err, setError);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={isEdit ? 'Editar usuario' : 'Nuevo usuario'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="fullName">Nombre completo *</Label>
          <Input id="fullName" {...register('fullName')} />
          <FieldError message={errors.fullName?.message} />
        </div>
        <div>
          <Label htmlFor="email">Email *</Label>
          <Input id="email" type="email" {...register('email')} />
          <FieldError message={errors.email?.message} />
        </div>
        <div>
          <Label htmlFor="password">
            {isEdit ? 'Nueva contrasena (dejar vacia para no cambiar)' : 'Contrasena *'}
          </Label>
          <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
          <FieldError message={errors.password?.message} />
        </div>
        <div>
          <Checkbox id="isActive" label="Activo" {...register('isActive')} />
        </div>
        <div>
          <Label>Roles</Label>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-gray-200 p-3">
            {roleOptions.isLoading && <p className="text-sm text-gray-500">Cargando...</p>}
            {roleOptions.data?.map((r) => (
              <div key={r.id}>
                <Checkbox
                  id={`role-${r.id}`}
                  label={r.name}
                  checked={selected.includes(r.id)}
                  onChange={() => toggle(r.id)}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {isEdit ? 'Guardar' : 'Crear'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
