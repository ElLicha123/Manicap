'use client';

import { useAuth } from '@/lib/auth/auth-provider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function DashboardHome() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Hola, {user?.fullName}</h1>
        <p className="text-gray-500">Bienvenido al sistema de gestion Manicap.</p>
      </div>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Tu sesion</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-gray-500">Roles: </span>
            {user?.roles.join(', ') || '-'}
          </p>
          <p>
            <span className="text-gray-500">Permisos: </span>
            {user?.permissions.length ?? 0}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
