'use client';

import { useState } from 'react';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { useAuditLogs } from './auditoria.api';

const actionColors: Record<string, string> = {
  CREATE: 'text-green-700',
  UPDATE: 'text-blue-700',
  DELETE: 'text-red-600',
};

export default function AuditoriaPage() {
  const canRead = useHasPermission(PERMISSIONS.AUDITORIA_READ);
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');

  const pageSize = 20;
  const list = useAuditLogs({ page, pageSize, entity, action });

  if (!canRead) {
    return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;
  }

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Auditoria</h1>

      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="Entidad (User, Role, Product...)"
          value={entity}
          onChange={(e) => {
            setEntity(e.target.value);
            setPage(1);
          }}
          className="max-w-xs"
        />
        <Select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="max-w-[160px]"
        >
          <option value="">Toda accion</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
        </Select>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Fecha</Th>
            <Th>Accion</Th>
            <Th>Entidad</Th>
            <Th>Usuario</Th>
            <Th>Cambios</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td className="whitespace-nowrap">
                {new Date(row.createdAt).toLocaleString('es-AR')}
              </Td>
              <Td>
                <span className={actionColors[row.action] ?? ''}>{row.action}</span>
              </Td>
              <Td>
                {row.entity}
                <span className="ml-1 font-mono text-xs text-gray-400">{row.entityId.slice(0, 8)}</span>
              </Td>
              <Td className="font-mono text-xs">{row.userId?.slice(0, 8) ?? '-'}</Td>
              <Td>
                <details>
                  <summary className="cursor-pointer text-xs text-green-700">ver</summary>
                  <pre className="mt-1 max-w-md overflow-x-auto rounded bg-gray-50 p-2 text-xs">
                    {JSON.stringify(row.changes, null, 2)}
                  </pre>
                </details>
              </Td>
            </tr>
          ))}
          {!list.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={5} className="py-6 text-center text-gray-500">
                Sin registros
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
