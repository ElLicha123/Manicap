'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  MedioPago,
  TipoRecibo,
  medioPagoLabels,
  tipoReciboLabels,
  type CreateReciboInput,
} from '@manicap/shared';
import { ApiError } from '@/lib/api/client';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useEntityOptions } from '../comprobantes/comprobantes.lookups';
import { useChequesEnCartera } from '../cheques/cheques.api';
import { useCreateRecibo } from './recibos.api';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const today = new Date().toISOString().slice(0, 10);

interface MedioRow {
  medio: MedioPago;
  importe: string;
  chequeId: string; // endoso de cartera (solo PAGO)
  chequeNumero: string;
  chequeBanco: string;
}

const emptyMedio = (): MedioRow => ({
  medio: MedioPago.EFECTIVO,
  importe: '',
  chequeId: '',
  chequeNumero: '',
  chequeBanco: '',
});

export function ReciboForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tipo, setTipo] = useState<TipoRecibo>(TipoRecibo.COBRO);
  const [businessEntityId, setBusinessEntityId] = useState('');
  const [fecha, setFecha] = useState(today);
  const [observaciones, setObservaciones] = useState('');
  const [medios, setMedios] = useState<MedioRow[]>([emptyMedio()]);

  const create = useCreateRecibo();
  const entities = useEntityOptions(tipo === TipoRecibo.COBRO ? 'cliente' : 'proveedor');
  const cartera = useChequesEnCartera(tipo === TipoRecibo.PAGO);

  const total = useMemo(
    () => medios.reduce((acc, m) => acc + (Number(m.importe) || 0), 0),
    [medios],
  );

  const setMedio = (i: number, patch: Partial<MedioRow>) =>
    setMedios((prev) => prev.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));

  const onSubmit = async () => {
    if (!businessEntityId) return toast.error('Seleccione un cliente/proveedor');
    if (medios.some((m) => !(Number(m.importe) > 0))) {
      return toast.error('Todos los medios deben tener importe mayor a 0');
    }

    const payloadMedios: CreateReciboInput['medios'] = medios.map((m) => {
      const base = { medio: m.medio, importe: Number(m.importe) };
      if (m.medio !== MedioPago.CHEQUE) return base;
      if (tipo === TipoRecibo.PAGO && m.chequeId) return { ...base, chequeId: m.chequeId };
      return { ...base, cheque: { numero: m.chequeNumero, banco: m.chequeBanco || undefined } };
    });

    try {
      await create.mutateAsync({
        tipo,
        fecha: fecha as unknown as Date,
        businessEntityId,
        observaciones: observaciones || undefined,
        medios: payloadMedios,
      });
      toast.success('Recibo emitido');
      onClose();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'No se pudo emitir el recibo');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Nuevo recibo" className="max-w-3xl">
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="tipo">Tipo *</Label>
            <Select
              id="tipo"
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value as TipoRecibo);
                setBusinessEntityId('');
                setMedios([emptyMedio()]);
              }}
            >
              {Object.values(TipoRecibo).map((t) => (
                <option key={t} value={t}>
                  {tipoReciboLabels[t]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="fecha">Fecha *</Label>
            <Input id="fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="entity">{tipo === TipoRecibo.COBRO ? 'Cliente' : 'Proveedor'} *</Label>
            <Select
              id="entity"
              value={businessEntityId}
              onChange={(e) => setBusinessEntityId(e.target.value)}
            >
              <option value="">Seleccionar...</option>
              {entities.data?.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.razonSocial}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Medios de pago</Label>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setMedios((p) => [...p, emptyMedio()])}
            >
              + Agregar
            </Button>
          </div>

          <div className="space-y-2">
            {medios.map((m, i) => (
              <div key={i} className="rounded-md border border-gray-200 p-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="w-40">
                    <Label>Medio</Label>
                    <Select value={m.medio} onChange={(e) => setMedio(i, { medio: e.target.value as MedioPago })}>
                      {Object.values(MedioPago).map((mp) => (
                        <option key={mp} value={mp}>
                          {medioPagoLabels[mp]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="w-32">
                    <Label>Importe</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={m.importe}
                      onChange={(e) => setMedio(i, { importe: e.target.value })}
                    />
                  </div>
                  {medios.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setMedios((p) => p.filter((_, idx) => idx !== i))}>
                      Quitar
                    </Button>
                  )}
                </div>

                {m.medio === MedioPago.CHEQUE && (
                  <div className="mt-2 flex flex-wrap items-end gap-2 border-t border-gray-100 pt-2">
                    {tipo === TipoRecibo.PAGO && (
                      <div className="w-64">
                        <Label>Cheque de cartera (endosar)</Label>
                        <Select value={m.chequeId} onChange={(e) => setMedio(i, { chequeId: e.target.value })}>
                          <option value="">— Cheque propio (nuevo) —</option>
                          {cartera.data?.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.numero} · {money.format(Number(c.importe))}
                            </option>
                          ))}
                        </Select>
                      </div>
                    )}
                    {!(tipo === TipoRecibo.PAGO && m.chequeId) && (
                      <>
                        <div className="w-40">
                          <Label>N° cheque</Label>
                          <Input value={m.chequeNumero} onChange={(e) => setMedio(i, { chequeNumero: e.target.value })} />
                        </div>
                        <div className="w-40">
                          <Label>Banco</Label>
                          <Input value={m.chequeBanco} onChange={(e) => setMedio(i, { chequeBanco: e.target.value })} />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="text-right text-lg font-bold">
          Total: <span className="tabular-nums">{money.format(total)}</span>
        </div>

        <div>
          <Label htmlFor="obs">Observaciones</Label>
          <Textarea id="obs" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose} disabled={create.isPending}>
            Cancelar
          </Button>
          <Button type="button" onClick={onSubmit} loading={create.isPending}>
            Emitir
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
