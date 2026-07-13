'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, Th, Td } from '@/components/ui/table';
import { useCuentaOptions, useMayor } from '../contabilidad.api';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

export default function MayorPage() {
  return (
    <Suspense>
      <MayorInner />
    </Suspense>
  );
}

function MayorInner() {
  const canRead = useHasPermission(PERMISSIONS.CONTABILIDAD_READ);
  const sp = useSearchParams();
  const [cuentaId, setCuentaId] = useState(sp.get('cuenta') ?? '');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const cuentas = useCuentaOptions();
  const mayor = useMayor(cuentaId, { desde, hasta });

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Libro mayor</h1>

      <div className="flex flex-wrap items-end gap-2">
        <div className="w-72">
          <Label htmlFor="cuenta">Cuenta</Label>
          <Select id="cuenta" value={cuentaId} onChange={(e) => setCuentaId(e.target.value)}>
            <option value="">Seleccionar...</option>
            {cuentas.data?.map((c) => (
              <option key={c.id} value={c.id}>{c.codigo} - {c.nombre}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="desde">Desde</Label>
          <Input id="desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="hasta">Hasta</Label>
          <Input id="hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </div>
      </div>

      {cuentaId && mayor.data && (
        <>
          <p className="text-sm text-gray-600">
            {mayor.data.cuenta.codigo} — {mayor.data.cuenta.nombre}
          </p>
          <Table>
            <thead>
              <tr>
                <Th>Fecha</Th>
                <Th>N° asiento</Th>
                <Th>Descripcion</Th>
                <Th className="text-right">Debe</Th>
                <Th className="text-right">Haber</Th>
                <Th className="text-right">Saldo</Th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <Td colSpan={5} className="text-gray-500">Saldo inicial</Td>
                <Td className="text-right tabular-nums">{money.format(Number(mayor.data.saldoInicial))}</Td>
              </tr>
              {mayor.data.movimientos.map((m, i) => (
                <tr key={i}>
                  <Td className="whitespace-nowrap">{new Date(m.fecha).toLocaleDateString('es-AR')}</Td>
                  <Td className="font-mono text-xs">{m.asientoNumero}</Td>
                  <Td>{m.descripcion}</Td>
                  <Td className="text-right tabular-nums">{Number(m.debe) ? money.format(Number(m.debe)) : '-'}</Td>
                  <Td className="text-right tabular-nums">{Number(m.haber) ? money.format(Number(m.haber)) : '-'}</Td>
                  <Td className="text-right tabular-nums">{money.format(Number(m.saldo))}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="text-right text-lg font-bold">
            Saldo final: <span className="tabular-nums">{money.format(Number(mayor.data.saldoFinal))}</span>
          </div>
        </>
      )}
    </div>
  );
}
