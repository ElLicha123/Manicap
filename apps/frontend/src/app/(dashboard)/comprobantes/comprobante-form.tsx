'use client';

import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  createComprobanteSchema,
  type CreateComprobanteInput,
  TipoComprobante,
  TIPO_COMPROBANTE_META,
  calcularTotales,
} from '@manicap/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FieldError } from '@/components/ui/field-error';
import { handleFormError } from '@/lib/api/handle-error';
import { useCreateComprobante, useComprobantes } from './comprobantes.api';
import { usePuntosVentaOptions, useEntityOptions, useProductOptions } from './comprobantes.lookups';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const today = new Date().toISOString().slice(0, 10);

type FormInput = z.input<typeof createComprobanteSchema>;

export function ComprobanteForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateComprobante();
  const puntosVenta = usePuntosVentaOptions();
  const products = useProductOptions();

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, CreateComprobanteInput>({
    resolver: zodResolver(createComprobanteSchema),
    defaultValues: {
      tipo: TipoComprobante.FACTURA_A,
      fecha: today as unknown as Date,
      puntoDeVentaId: '',
      businessEntityId: '',
      numeroExterno: '',
      comprobanteAsociadoId: '',
      observaciones: '',
      remitoViaje: { transportista: '', patente: '', destino: '' },
      items: [{ descripcion: '', cantidad: 1, precioUnitario: 0, alicuotaIva: 21 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const tipo = watch('tipo') as TipoComprobante;
  const meta = TIPO_COMPROBANTE_META[tipo];
  const entities = useEntityOptions(meta.clase === 'VENTA' ? 'cliente' : 'proveedor');
  const asociados = useComprobantes({ page: 1, pageSize: 100, estado: 'EMITIDO' });

  const items = watch('items') ?? [];
  const totales = calcularTotales(
    items.map((i) => ({
      cantidad: Number(i.cantidad) || 0,
      precioUnitario: Number(i.precioUnitario) || 0,
      alicuotaIva: Number(i.alicuotaIva) || 0,
    })),
    { ivaIncluido: meta.letra === 'B' },
  );

  const onProductChange = (index: number, productId: string) => {
    const p = products.data?.find((x) => x.id === productId);
    if (p) {
      setValue(`items.${index}.descripcion`, p.nombre);
      setValue(`items.${index}.precioUnitario`, Number(p.precioUnitario));
      setValue(`items.${index}.alicuotaIva`, Number(p.alicuotaIva));
      setValue(`items.${index}.productId`, p.id);
    }
  };

  const onSubmit = async (values: CreateComprobanteInput) => {
    // Limpia campos no aplicables al tipo elegido.
    const payload: CreateComprobanteInput = { ...values };
    if (!meta.numeraInterno) payload.puntoDeVentaId = undefined;
    if (tipo !== TipoComprobante.FACTURA_COMPRA) payload.numeroExterno = undefined;
    if (!meta.requiereAsociado) payload.comprobanteAsociadoId = undefined;
    if (!meta.requiereRemitoViaje) payload.remitoViaje = undefined;
    try {
      await create.mutateAsync(payload);
      toast.success('Comprobante emitido');
      onClose();
    } catch (err) {
      handleFormError(err, setError);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Nuevo comprobante" className="max-w-4xl">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="tipo">Tipo *</Label>
            <Select id="tipo" {...register('tipo')}>
              {Object.entries(TIPO_COMPROBANTE_META).map(([v, m]) => (
                <option key={v} value={v}>
                  {m.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="fecha">Fecha *</Label>
            <Input id="fecha" type="date" {...register('fecha')} />
          </div>
          {meta.numeraInterno && (
            <div>
              <Label htmlFor="puntoDeVentaId">Punto de venta *</Label>
              <Select id="puntoDeVentaId" {...register('puntoDeVentaId')}>
                <option value="">Seleccionar...</option>
                {puntosVenta.data?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.numero} - {p.nombre}
                  </option>
                ))}
              </Select>
              <FieldError message={errors.puntoDeVentaId?.message} />
            </div>
          )}
          <div className="sm:col-span-2">
            <Label htmlFor="businessEntityId">
              {meta.clase === 'VENTA' ? 'Cliente' : 'Proveedor'} *
            </Label>
            <Select id="businessEntityId" {...register('businessEntityId')}>
              <option value="">Seleccionar...</option>
              {entities.data?.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.razonSocial}
                </option>
              ))}
            </Select>
            <FieldError message={errors.businessEntityId?.message} />
          </div>
          {tipo === TipoComprobante.FACTURA_COMPRA && (
            <div>
              <Label htmlFor="numeroExterno">N° comprobante proveedor</Label>
              <Input id="numeroExterno" {...register('numeroExterno')} />
            </div>
          )}
          {meta.requiereAsociado && (
            <div className="sm:col-span-3">
              <Label htmlFor="comprobanteAsociadoId">Comprobante asociado *</Label>
              <Select id="comprobanteAsociadoId" {...register('comprobanteAsociadoId')}>
                <option value="">Seleccionar...</option>
                {asociados.data?.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {TIPO_COMPROBANTE_META[c.tipo].label} {c.numero ?? c.numeroExterno} —{' '}
                    {c.businessEntity.razonSocial}
                  </option>
                ))}
              </Select>
              <FieldError message={errors.comprobanteAsociadoId?.message} />
            </div>
          )}
        </div>

        {meta.requiereRemitoViaje && (
          <div className="grid grid-cols-1 gap-4 rounded-md bg-gray-50 p-3 sm:grid-cols-3">
            <div className="sm:col-span-3 text-sm font-medium text-gray-600">Remito de viaje</div>
            <Input placeholder="Transportista" {...register('remitoViaje.transportista')} />
            <Input placeholder="Patente" {...register('remitoViaje.patente')} />
            <Input placeholder="Destino" {...register('remitoViaje.destino')} />
          </div>
        )}

        {/* Items */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Items</Label>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                append({ descripcion: '', cantidad: 1, precioUnitario: 0, alicuotaIva: 21 })
              }
            >
              + Agregar
            </Button>
          </div>
          <FieldError message={errors.items?.message as string | undefined} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500">
                  <th className="p-1">Producto</th>
                  <th className="p-1">Descripcion</th>
                  <th className="p-1 w-20">Cant.</th>
                  <th className="p-1 w-24">Precio</th>
                  <th className="p-1 w-20">IVA%</th>
                  <th className="p-1 w-24 text-right">Subtotal</th>
                  <th className="p-1"></th>
                </tr>
              </thead>
              <tbody>
                {fields.map((field, i) => (
                  <tr key={field.id}>
                    <td className="p-1">
                      <Select
                        className="h-9"
                        defaultValue=""
                        onChange={(e) => onProductChange(i, e.target.value)}
                      >
                        <option value="">(libre)</option>
                        {products.data?.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="p-1">
                      <Input className="h-9" {...register(`items.${i}.descripcion`)} />
                    </td>
                    <td className="p-1">
                      <Input className="h-9" type="number" step="0.001" {...register(`items.${i}.cantidad`)} />
                    </td>
                    <td className="p-1">
                      <Input className="h-9" type="number" step="0.0001" {...register(`items.${i}.precioUnitario`)} />
                    </td>
                    <td className="p-1">
                      <Input className="h-9" type="number" step="0.01" {...register(`items.${i}.alicuotaIva`)} />
                    </td>
                    <td className="p-1 text-right tabular-nums">
                      {money.format(totales.items[i]?.subtotal ?? 0)}
                    </td>
                    <td className="p-1">
                      {fields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => remove(i)}
                          className="text-red-500 hover:text-red-700"
                          aria-label="Quitar"
                        >
                          &#x2715;
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 border-t border-gray-100 pt-3 text-sm">
          <div>Subtotal: <span className="font-medium tabular-nums">{money.format(totales.subtotal)}</span></div>
          <div>IVA: <span className="font-medium tabular-nums">{money.format(totales.iva)}</span></div>
          <div className="text-base font-bold">Total: <span className="tabular-nums">{money.format(totales.total)}</span></div>
        </div>

        <div>
          <Label htmlFor="observaciones">Observaciones</Label>
          <Textarea id="observaciones" {...register('observaciones')} />
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Emitir
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
