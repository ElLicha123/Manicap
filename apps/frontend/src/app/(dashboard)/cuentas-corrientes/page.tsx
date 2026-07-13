'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { useCcResumen } from './cuentas-corrientes.api';

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

export default function CuentasCorrientesPage() {
  const canRead = useHasPermission(PERMISSIONS.CUENTAS_CORRIENTES_READ);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [tipo, setTipo] = useState('');

  const pageSize = 20;
  const list = useCcResumen({ page, pageSize, search, tipo });

  if (!canRead) {
    return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;
  }

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Cuentas corrientes</h1>

      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="Buscar por razon social..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="max-w-xs"
        />
        <Select
          value={tipo}
          onChange={(e) => {
            setTipo(e.target.value);
            setPage(1);
          }}
          className="max-w-[180px]"
        >
          <option value="">Todos</option>
          <option value="cliente">Clientes</option>
          <option value="proveedor">Proveedores</option>
        </Select>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Razon social</Th>
            <Th>Rol</Th>
            <Th className="text-right">Saldo</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const saldo = Number(row.saldo);
            return (
              <tr key={row.id}>
                <Td className="font-medium text-gray-900">{row.razonSocial}</Td>
                <Td>
                  {[row.esCliente && 'Cliente', row.esProveedor && 'Proveedor']
                    .filter(Boolean)
                    .join(' / ')}
                </Td>
                <Td className={`text-right tabular-nums ${saldo < 0 ? 'text-red-600' : 'text-gray-900'}`}>
                  {money.format(saldo)}
                </Td>
                <Td className="text-right">
                  <Link href={`/cuentas-corrientes/${row.id}`}>
                    <Button variant="ghost" size="sm">
                      Ver extracto
                    </Button>
                  </Link>
                </Td>
              </tr>
            );
          })}
          {!list.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={4} className="py-6 text-center text-gray-500">
                Sin resultados
              </Td>
            </tr>
          )}
        </tbody>
      </Table>

      <Pagination
        page={page}
        pageSize={pageSize}
        total={list.data?.meta.total ?? 0}
        onPageChange={setPage}
      />
    </div>
  );
}
