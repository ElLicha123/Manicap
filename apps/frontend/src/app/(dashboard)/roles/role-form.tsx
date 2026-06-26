'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { createRoleSchema, type CreateRoleInput } from '@manicap/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field-error';
import { handleFormError } from '@/lib/api/handle-error';
import { rolesHooks, usePermissions, type RoleRow } from './roles.api';

export function RoleForm({
  open,
  onClose,
  role,
}: {
  open: boolean;
  onClose: () => void;
  role: RoleRow | null;
}) {
  const isEdit = !!role;
  const permissions = usePermissions();
  const create = rolesHooks.useCreate();
  const update = rolesHooks.useUpdate();

  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof createRoleSchema>, unknown, CreateRoleInput>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: role
      ? {
          name: role.name,
          description: role.description ?? '',
          permissionIds: role.permissions.map((p) => p.permission.id),
        }
      : { name: '', description: '', permissionIds: [] },
  });

  const selected = watch('permissionIds') ?? [];
  const toggle = (id: string) => {
    setValue(
      'permissionIds',
      selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
      { shouldDirty: true },
    );
  };

  const onSubmit = async (values: CreateRoleInput) => {
    try {
      if (isEdit) {
        await update.mutateAsync({ id: role.id, data: values });
        toast.success('Rol actualizado');
      } else {
        await create.mutateAsync(values);
        toast.success('Rol creado');
      }
      onClose();
    } catch (err) {
      handleFormError(err, setError);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={isEdit ? 'Editar rol' : 'Nuevo rol'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="name">Nombre *</Label>
          <Input id="name" {...register('name')} />
          <FieldError message={errors.name?.message} />
        </div>
        <div>
          <Label htmlFor="description">Descripcion</Label>
          <Textarea id="description" {...register('description')} />
        </div>
        <div>
          <Label>Permisos</Label>
          <div className="max-h-60 space-y-1 overflow-y-auto rounded-md border border-gray-200 p-3">
            {permissions.isLoading && <p className="text-sm text-gray-500">Cargando...</p>}
            {permissions.data?.map((p) => (
              <div key={p.id}>
                <Checkbox
                  id={`perm-${p.id}`}
                  label={p.code}
                  checked={selected.includes(p.id)}
                  onChange={() => toggle(p.id)}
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
