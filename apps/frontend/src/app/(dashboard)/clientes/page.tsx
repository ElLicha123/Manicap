'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { PERMISSIONS } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { Can } from '@/components/can';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, Th, Td } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { tipoDocumentoLabels } from '@/lib/labels';
import { clientesHooks, type BusinessEntityRow } from './clientes.api';
import { BusinessEntityForm } from './business-entity-form';

export default function ClientesPage() {
  const canRead = useHasPermission(PERMISSIONS.CLIENTES_READ);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [tipo, setTipo] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BusinessEntityRow | null>(null);
  const [toDelete, setToDelete] = useState<BusinessEntityRow | null>(null);

  const pageSize = 20;
  const list = clientesHooks.useList({ page, pageSize, search, tipo });
  const remove = clientesHooks.useRemove();

  if (!canRead) {
    return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;
  }

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (row: BusinessEntityRow) => {
    setEditing(row);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success('Eliminado');
      setToDelete(null);
    } catch {
      toast.error('No se pudo eliminar');
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Clientes / Proveedores</h1>
        <Can permission={PERMISSIONS.CLIENTES_CREATE}>
          <Button onClick={openNew}>Nuevo</Button>
        </Can>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="Buscar por razon social o documento..."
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
            <Th>Documento</Th>
            <Th>Rol</Th>
            <Th>Localidad</Th>
            <Th className="text-right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <Td>
                <div className="font-medium text-gray-900">{row.razonSocial}</div>
                {row.nombreFantasia && (
                  <div className="text-xs text-gray-500">{row.nombreFantasia}</div>
                )}
              </Td>
              <Td>
                {tipoDocumentoLabels[row.tipoDocumento]} {row.numeroDocumento}
              </Td>
              <Td>
                {[row.esCliente && 'Cliente', row.esProveedor && 'Proveedor']
                  .filter(Boolean)
                  .join(' / ')}
              </Td>
              <Td>{row.localidad ?? '-'}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <Can permission={PERMISSIONS.CLIENTES_UPDATE}>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
                      Editar
                    </Button>
                  </Can>
                  <Can permission={PERMISSIONS.CLIENTES_DELETE}>
                    <Button variant="ghost" size="sm" onClick={() => setToDelete(row)}>
                      Eliminar
                    </Button>
                  </Can>
                </div>
              </Td>
            </tr>
          ))}
          {!list.isLoading && rows.length === 0 && (
            <tr>
              <Td colSpan={5} className="py-6 text-center text-gray-500">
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

      {formOpen && (
        <BusinessEntityForm open={formOpen} onClose={() => setFormOpen(false)} entity={editing} />
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar"
        message={`Eliminar a "${toDelete?.razonSocial}"? Esta accion se puede revertir desde la base (soft-delete).`}
        confirmLabel="Eliminar"
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
