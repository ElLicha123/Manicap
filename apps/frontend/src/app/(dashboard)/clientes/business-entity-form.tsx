'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  createBusinessEntitySchema,
  type CreateBusinessEntityInput,
  CondicionIva,
  TipoDocumento,
} from '@manicap/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field-error';
import { handleFormError } from '@/lib/api/handle-error';
import { condicionIvaLabels, tipoDocumentoLabels } from '@/lib/labels';
import { clientesHooks, type BusinessEntityRow } from './clientes.api';

const empty: CreateBusinessEntityInput = {
  razonSocial: '',
  nombreFantasia: '',
  tipoDocumento: TipoDocumento.CUIT,
  numeroDocumento: '',
  condicionIva: CondicionIva.RESPONSABLE_INSCRIPTO,
  esCliente: true,
  esProveedor: false,
  email: '',
  telefono: '',
  direccion: '',
  localidad: '',
  provincia: '',
};

export function BusinessEntityForm({
  open,
  onClose,
  entity,
}: {
  open: boolean;
  onClose: () => void;
  entity: BusinessEntityRow | null;
}) {
  const isEdit = !!entity;
  const create = clientesHooks.useCreate();
  const update = clientesHooks.useUpdate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof createBusinessEntitySchema>, unknown, CreateBusinessEntityInput>({
    resolver: zodResolver(createBusinessEntitySchema),
    defaultValues: entity
      ? {
          razonSocial: entity.razonSocial,
          nombreFantasia: entity.nombreFantasia ?? '',
          tipoDocumento: entity.tipoDocumento,
          numeroDocumento: entity.numeroDocumento,
          condicionIva: entity.condicionIva,
          esCliente: entity.esCliente,
          esProveedor: entity.esProveedor,
          email: entity.email ?? '',
          telefono: entity.telefono ?? '',
          direccion: entity.direccion ?? '',
          localidad: entity.localidad ?? '',
          provincia: entity.provincia ?? '',
        }
      : empty,
  });

  const onSubmit = async (values: CreateBusinessEntityInput) => {
    try {
      if (isEdit) {
        await update.mutateAsync({ id: entity.id, data: values });
        toast.success('Cliente/proveedor actualizado');
      } else {
        await create.mutateAsync(values);
        toast.success('Cliente/proveedor creado');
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
      title={isEdit ? 'Editar cliente/proveedor' : 'Nuevo cliente/proveedor'}
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="razonSocial">Razon social *</Label>
            <Input id="razonSocial" {...register('razonSocial')} />
            <FieldError message={errors.razonSocial?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="nombreFantasia">Nombre de fantasia</Label>
            <Input id="nombreFantasia" {...register('nombreFantasia')} />
          </div>
          <div>
            <Label htmlFor="tipoDocumento">Tipo de documento *</Label>
            <Select id="tipoDocumento" {...register('tipoDocumento')}>
              {Object.entries(tipoDocumentoLabels).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="numeroDocumento">Numero *</Label>
            <Input id="numeroDocumento" {...register('numeroDocumento')} />
            <FieldError message={errors.numeroDocumento?.message} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="condicionIva">Condicion IVA *</Label>
            <Select id="condicionIva" {...register('condicionIva')}>
              {Object.entries(condicionIvaLabels).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-6 sm:col-span-2">
            <Checkbox id="esCliente" label="Es cliente" {...register('esCliente')} />
            <Checkbox id="esProveedor" label="Es proveedor" {...register('esProveedor')} />
          </div>
          <FieldError message={errors.esCliente?.message} />
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register('email')} />
            <FieldError message={errors.email?.message} />
          </div>
          <div>
            <Label htmlFor="telefono">Telefono</Label>
            <Input id="telefono" {...register('telefono')} />
          </div>
          <div>
            <Label htmlFor="localidad">Localidad</Label>
            <Input id="localidad" {...register('localidad')} />
          </div>
          <div>
            <Label htmlFor="provincia">Provincia</Label>
            <Input id="provincia" {...register('provincia')} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="direccion">Direccion</Label>
            <Input id="direccion" {...register('direccion')} />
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
