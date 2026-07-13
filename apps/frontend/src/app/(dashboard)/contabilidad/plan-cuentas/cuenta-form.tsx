'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { createCuentaSchema, type CreateCuentaInput, TipoCuenta, tipoCuentaLabels } from '@manicap/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field-error';
import { handleFormError } from '@/lib/api/handle-error';
import { cuentasHooks, type CuentaRow } from '../contabilidad.api';

export function CuentaForm({
  open,
  onClose,
  cuenta,
}: {
  open: boolean;
  onClose: () => void;
  cuenta: CuentaRow | null;
}) {
  const isEdit = !!cuenta;
  const create = cuentasHooks.useCreate();
  const update = cuentasHooks.useUpdate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof createCuentaSchema>, unknown, CreateCuentaInput>({
    resolver: zodResolver(createCuentaSchema),
    defaultValues: cuenta
      ? { codigo: cuenta.codigo, nombre: cuenta.nombre, tipo: cuenta.tipo, imputable: cuenta.imputable }
      : { codigo: '', nombre: '', tipo: TipoCuenta.ACTIVO, imputable: true },
  });

  const onSubmit = async (values: CreateCuentaInput) => {
    try {
      if (isEdit) {
        await update.mutateAsync({ id: cuenta.id, data: values });
        toast.success('Cuenta actualizada');
      } else {
        await create.mutateAsync(values);
        toast.success('Cuenta creada');
      }
      onClose();
    } catch (err) {
      handleFormError(err, setError);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={isEdit ? 'Editar cuenta' : 'Nueva cuenta'} className="max-w-md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="codigo">Codigo *</Label>
          <Input id="codigo" {...register('codigo')} />
          <FieldError message={errors.codigo?.message} />
        </div>
        <div>
          <Label htmlFor="nombre">Nombre *</Label>
          <Input id="nombre" {...register('nombre')} />
          <FieldError message={errors.nombre?.message} />
        </div>
        <div>
          <Label htmlFor="tipo">Tipo *</Label>
          <Select id="tipo" {...register('tipo')}>
            {Object.values(TipoCuenta).map((t) => (
              <option key={t} value={t}>{tipoCuentaLabels[t]}</option>
            ))}
          </Select>
        </div>
        <div>
          <Checkbox id="imputable" label="Imputable (puede recibir asientos)" {...register('imputable')} />
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>{isEdit ? 'Guardar' : 'Crear'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
