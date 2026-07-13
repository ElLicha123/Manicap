'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api/client';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useCreateAsiento, useCuentaOptions } from '../contabilidad.api';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const today = new Date().toISOString().slice(0, 10);

interface LineaRow {
  cuentaContableId: string;
  debe: string;
  haber: string;
  descripcion: string;
}
const emptyLinea = (): LineaRow => ({ cuentaContableId: '', debe: '', haber: '', descripcion: '' });

export function AsientoForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [fecha, setFecha] = useState(today);
  const [descripcion, setDescripcion] = useState('');
  const [lineas, setLineas] = useState<LineaRow[]>([emptyLinea(), emptyLinea()]);
  const create = useCreateAsiento();
  const cuentas = useCuentaOptions();

  const totalDebe = useMemo(() => lineas.reduce((a, l) => a + (Number(l.debe) || 0), 0), [lineas]);
  const totalHaber = useMemo(() => lineas.reduce((a, l) => a + (Number(l.haber) || 0), 0), [lineas]);
  const balanceado = Math.round(totalDebe * 100) === Math.round(totalHaber * 100) && totalDebe > 0;

  const setLinea = (i: number, patch: Partial<LineaRow>) =>
    setLineas((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));

  const onSubmit = async () => {
    if (!descripcion.trim()) return toast.error('Ingrese una descripcion');
    if (!balanceado) return toast.error('El asiento no balancea');
    if (lineas.some((l) => !l.cuentaContableId)) return toast.error('Seleccione la cuenta en cada linea');
    try {
      await create.mutateAsync({
        fecha: fecha as unknown as Date,
        descripcion,
        lineas: lineas.map((l) => ({
          cuentaContableId: l.cuentaContableId,
          debe: Number(l.debe) || 0,
          haber: Number(l.haber) || 0,
          descripcion: l.descripcion || undefined,
        })),
      });
      toast.success('Asiento registrado');
      onClose();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'No se pudo registrar');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Nuevo asiento" className="max-w-3xl">
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="fecha">Fecha *</Label>
            <Input id="fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="descripcion">Descripcion *</Label>
            <Input id="descripcion" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Lineas</Label>
            <Button type="button" variant="secondary" size="sm" onClick={() => setLineas((p) => [...p, emptyLinea()])}>
              + Agregar linea
            </Button>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500">
                <th className="p-1">Cuenta</th>
                <th className="p-1 w-28">Debe</th>
                <th className="p-1 w-28">Haber</th>
                <th className="p-1"></th>
              </tr>
            </thead>
            <tbody>
              {lineas.map((l, i) => (
                <tr key={i}>
                  <td className="p-1">
                    <Select className="h-9" value={l.cuentaContableId} onChange={(e) => setLinea(i, { cuentaContableId: e.target.value })}>
                      <option value="">Seleccionar...</option>
                      {cuentas.data?.map((c) => (
                        <option key={c.id} value={c.id}>{c.codigo} - {c.nombre}</option>
                      ))}
                    </Select>
                  </td>
                  <td className="p-1">
                    <Input className="h-9" type="number" step="0.01" value={l.debe} onChange={(e) => setLinea(i, { debe: e.target.value, haber: '' })} />
                  </td>
                  <td className="p-1">
                    <Input className="h-9" type="number" step="0.01" value={l.haber} onChange={(e) => setLinea(i, { haber: e.target.value, debe: '' })} />
                  </td>
                  <td className="p-1">
                    {lineas.length > 2 && (
                      <button type="button" onClick={() => setLineas((p) => p.filter((_, idx) => idx !== i))} className="text-red-500 hover:text-red-700">
                        &#x2715;
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-6 border-t border-gray-100 pt-3 text-sm">
          <span>Debe: <span className="font-medium tabular-nums">{money.format(totalDebe)}</span></span>
          <span>Haber: <span className="font-medium tabular-nums">{money.format(totalHaber)}</span></span>
          <span className={balanceado ? 'font-bold text-green-700' : 'font-bold text-red-600'}>
            {balanceado ? 'Balanceado' : 'No balancea'}
          </span>
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>Cancelar</Button>
          <Button onClick={onSubmit} loading={create.isPending} disabled={!balanceado}>Registrar</Button>
        </div>
      </div>
    </Dialog>
  );
}
