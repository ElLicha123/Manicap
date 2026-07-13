'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { apiFetch } from '@/lib/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, Th, Td } from '@/components/ui/table';
import { useCcExtracto } from '../cuentas-corrientes.api';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

interface Entity {
  razonSocial: string;
  tipoDocumento: string;
  numeroDocumento: string;
}

export default function ExtractoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const canRead = useHasPermission(PERMISSIONS.CUENTAS_CORRIENTES_READ);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const entity = useQuery({
    queryKey: ['business-entities', 'one', id],
    queryFn: () => apiFetch<Entity>(`/business-entities/${id}`),
    enabled: canRead,
  });
  const extracto = useCcExtracto(id, { desde, hasta });

  if (!canRead) return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;

  const data = extracto.data;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/cuentas-corrientes">
          <Button variant="secondary" size="sm">
            &larr; Volver
          </Button>
        </Link>
        <Button size="sm" onClick={() => window.print()}>
          Imprimir / PDF
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-2 print:hidden">
        <div>
          <Label htmlFor="desde">Desde</Label>
          <Input id="desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="hasta">Hasta</Label>
          <Input id="hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </div>
      </div>

      <div className="mx-auto max-w-3xl rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-4 border-b border-gray-200 pb-3">
          <h2 className="text-xl font-bold text-gray-900">Extracto de cuenta corriente</h2>
          <p className="text-sm text-gray-600">
            {entity.data?.razonSocial}
            {entity.data ? ` · ${entity.data.tipoDocumento} ${entity.data.numeroDocumento}` : ''}
          </p>
        </div>

        <Table>
          <thead>
            <tr>
              <Th>Fecha</Th>
              <Th>Descripcion</Th>
              <Th className="text-right">Debe</Th>
              <Th className="text-right">Haber</Th>
              <Th className="text-right">Saldo</Th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <Td colSpan={4} className="text-gray-500">
                Saldo inicial
              </Td>
              <Td className="text-right tabular-nums">{money.format(Number(data?.saldoInicial ?? 0))}</Td>
            </tr>
            {data?.movimientos.map((m) => (
              <tr key={m.id}>
                <Td className="whitespace-nowrap">{new Date(m.fecha).toLocaleDateString('es-AR')}</Td>
                <Td>{m.descripcion}</Td>
                <Td className="text-right tabular-nums">
                  {Number(m.debe) ? money.format(Number(m.debe)) : '-'}
                </Td>
                <Td className="text-right tabular-nums">
                  {Number(m.haber) ? money.format(Number(m.haber)) : '-'}
                </Td>
                <Td className="text-right tabular-nums">{money.format(Number(m.saldo))}</Td>
              </tr>
            ))}
            {data && data.movimientos.length === 0 && (
              <tr>
                <Td colSpan={5} className="py-4 text-center text-gray-500">
                  Sin movimientos en el periodo
                </Td>
              </tr>
            )}
          </tbody>
        </Table>

        <div className="mt-4 text-right text-lg font-bold">
          Saldo final: <span className="tabular-nums">{money.format(Number(data?.saldoFinal ?? 0))}</span>
        </div>
      </div>
    </div>
  );
}
