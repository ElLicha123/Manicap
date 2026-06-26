import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type { Paginated } from '@manicap/shared';
import { apiFetch } from '@/lib/api/client';
import { toQueryString } from '@/lib/api/query';

export interface AuditLogRow {
  id: string;
  userId: string | null;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  entity: string;
  entityId: string;
  changes: unknown;
  createdAt: string;
}

export function useAuditLogs(params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['audit-logs', params],
    queryFn: () => apiFetch<Paginated<AuditLogRow>>(`/audit-logs${toQueryString(params)}`),
    placeholderData: keepPreviousData,
  });
}
