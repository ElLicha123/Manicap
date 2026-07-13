'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { createPuntoVentaSchema, type CreatePuntoVentaInput } from '@manicap/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field-error';
import { handleFormError } from '@/lib/api/handle-error';
import { puntosVentaHooks, type PuntoVentaRow } from './puntos-venta.api';

export function PuntoVentaForm({
  open,
  onClose,
  puntoVenta,
}: {
  open: boolean;
  onClose: () => void;
  puntoVenta: PuntoVentaRow | null;
}) {
  const isEdit = !!puntoVenta;
  const create = puntosVentaHooks.useCreate();
  const update = puntosVentaHooks.useUpdate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof createPuntoVentaSchema>, unknown, CreatePuntoVentaInput>({
    resolver: zodResolver(createPuntoVentaSchema),
    defaultValues: puntoVenta
      ? { numero: puntoVenta.numero, nombre: puntoVenta.nombre, activo: puntoVenta.activo }
      : { numero: undefined, nombre: '', activo: true },
  });

  const onSubmit = async (values: CreatePuntoVentaInput) => {
    try {
      if (isEdit) {
        await update.mutateAsync({ id: puntoVenta.id, data: values });
        toast.success('Punto de venta actualizado');
      } else {
        await create.mutateAsync(values);
        toast.success('Punto de venta creado');
      }
      onClose();
    } catch (err) {
      handleFormError(err, setError);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Editar punto de venta' : 'Nuevo punto de venta'}
      className="max-w-md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="numero">Numero *</Label>
          <Input id="numero" type="number" {...register('numero')} />
          <FieldError message={errors.numero?.message} />
        </div>
        <div>
          <Label htmlFor="nombre">Nombre *</Label>
          <Input id="nombre" {...register('nombre')} />
          <FieldError message={errors.nombre?.message} />
        </div>
        <div>
          <Checkbox id="activo" label="Activo" {...register('activo')} />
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
