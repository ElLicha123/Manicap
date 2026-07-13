'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { TipoMovimientoStock, tipoMovimientoStockLabels } from '@manicap/shared';
import { ApiError } from '@/lib/api/client';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useMovimientoManual, type ExistenciaRow } from './stock.api';

export function MovimientoForm({
  open,
  onClose,
  producto,
}: {
  open: boolean;
  onClose: () => void;
  producto: ExistenciaRow;
}) {
  const [tipo, setTipo] = useState<TipoMovimientoStock>(TipoMovimientoStock.INGRESO);
  const [cantidad, setCantidad] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const mov = useMovimientoManual();

  const onSubmit = async () => {
    if (!(Number(cantidad) >= 0) || cantidad === '') return toast.error('Ingrese una cantidad');
    if (!descripcion.trim()) return toast.error('Ingrese un motivo');
    try {
      await mov.mutateAsync({ productId: producto.id, tipo, cantidad: Number(cantidad), descripcion });
      toast.success('Movimiento registrado');
      onClose();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'No se pudo registrar');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={`Movimiento de stock — ${producto.nombre}`} className="max-w-md">
      <div className="space-y-4">
        <p className="text-sm text-gray-500">
          Stock actual: <span className="font-medium">{producto.stock}</span>
        </p>
        <div>
          <Label htmlFor="tipo">Tipo</Label>
          <Select id="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimientoStock)}>
            {Object.values(TipoMovimientoStock).map((t) => (
              <option key={t} value={t}>
                {tipoMovimientoStockLabels[t]}
              </option>
            ))}
          </Select>
          <p className="mt-1 text-xs text-gray-400">
            {tipo === 'AJUSTE' ? 'Fija el stock al valor indicado.' : tipo === 'INGRESO' ? 'Suma al stock.' : 'Resta del stock.'}
          </p>
        </div>
        <div>
          <Label htmlFor="cantidad">Cantidad</Label>
          <Input id="cantidad" type="number" step="0.001" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="desc">Motivo</Label>
          <Input id="desc" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={mov.isPending}>
            Cancelar
          </Button>
          <Button onClick={onSubmit} loading={mov.isPending}>
            Registrar
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
