'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { createProductSchema, type CreateProductInput, UnidadMedida } from '@manicap/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field-error';
import { handleFormError } from '@/lib/api/handle-error';
import { unidadMedidaLabels } from '@/lib/labels';
import { productosHooks, type ProductRow } from './productos.api';

export function ProductForm({
  open,
  onClose,
  product,
}: {
  open: boolean;
  onClose: () => void;
  product: ProductRow | null;
}) {
  const isEdit = !!product;
  const create = productosHooks.useCreate();
  const update = productosHooks.useUpdate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof createProductSchema>, unknown, CreateProductInput>({
    resolver: zodResolver(createProductSchema),
    defaultValues: product
      ? {
          codigo: product.codigo,
          nombre: product.nombre,
          descripcion: product.descripcion ?? '',
          unidadMedida: product.unidadMedida,
          precioUnitario: Number(product.precioUnitario),
          alicuotaIva: Number(product.alicuotaIva),
          rnpa: product.rnpa ?? '',
          codigoBarras: product.codigoBarras ?? '',
          activo: product.activo,
          stockMinimo: Number(product.stockMinimo),
        }
      : {
          codigo: '',
          nombre: '',
          descripcion: '',
          unidadMedida: UnidadMedida.KG,
          precioUnitario: 0,
          alicuotaIva: 21,
          rnpa: '',
          codigoBarras: '',
          activo: true,
          stockMinimo: 0,
        },
  });

  const onSubmit = async (values: CreateProductInput) => {
    try {
      if (isEdit) {
        await update.mutateAsync({ id: product.id, data: values });
        toast.success('Producto actualizado');
      } else {
        await create.mutateAsync(values);
        toast.success('Producto creado');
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
      title={isEdit ? 'Editar producto' : 'Nuevo producto'}
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <Label htmlFor="unidadMedida">Unidad *</Label>
            <Select id="unidadMedida" {...register('unidadMedida')}>
              {Object.entries(unidadMedidaLabels).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="precioUnitario">Precio *</Label>
              <Input
                id="precioUnitario"
                type="number"
                step="0.01"
                {...register('precioUnitario')}
              />
              <FieldError message={errors.precioUnitario?.message} />
            </div>
            <div>
              <Label htmlFor="alicuotaIva">IVA %</Label>
              <Input id="alicuotaIva" type="number" step="0.01" {...register('alicuotaIva')} />
              <FieldError message={errors.alicuotaIva?.message} />
            </div>
          </div>
          <div>
            <Label htmlFor="rnpa">RNPA</Label>
            <Input id="rnpa" {...register('rnpa')} />
          </div>
          <div>
            <Label htmlFor="codigoBarras">Codigo de barra</Label>
            <Input id="codigoBarras" {...register('codigoBarras')} />
          </div>
          <div>
            <Label htmlFor="stockMinimo">Stock minimo (alerta)</Label>
            <Input id="stockMinimo" type="number" step="0.001" {...register('stockMinimo')} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="descripcion">Descripcion</Label>
            <Textarea id="descripcion" {...register('descripcion')} />
          </div>
          <div className="sm:col-span-2">
            <Checkbox id="activo" label="Activo" {...register('activo')} />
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
