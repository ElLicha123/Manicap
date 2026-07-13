'use client';

import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { PERMISSIONS, CondicionIva, isValidCuit } from '@manicap/shared';
import { useHasPermission } from '@/lib/auth/auth-provider';
import { apiFetch } from '@/lib/api/client';
import { handleFormError } from '@/lib/api/handle-error';
import { condicionIvaLabels } from '@/lib/labels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field-error';

interface Company {
  razonSocial: string;
  cuit: string;
  condicionIva: string;
  domicilio: string | null;
  ingresosBrutos: string | null;
  inicioActividades: string | null;
}

const formSchema = z.object({
  razonSocial: z.string().min(1, 'La razon social es requerida'),
  cuit: z.string().refine(isValidCuit, 'CUIT invalido'),
  condicionIva: z.nativeEnum(CondicionIva),
  domicilio: z.string().optional(),
  ingresosBrutos: z.string().optional(),
  inicioActividades: z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;

export default function EmpresaPage() {
  const canRead = useHasPermission(PERMISSIONS.EMPRESA_READ);
  const canUpdate = useHasPermission(PERMISSIONS.EMPRESA_UPDATE);
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['empresa'],
    queryFn: () => apiFetch<Company | null>('/empresa'),
    enabled: canRead,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      razonSocial: '',
      cuit: '',
      condicionIva: CondicionIva.RESPONSABLE_INSCRIPTO,
      domicilio: '',
      ingresosBrutos: '',
      inicioActividades: '',
    },
  });

  useEffect(() => {
    if (query.data) {
      reset({
        razonSocial: query.data.razonSocial,
        cuit: query.data.cuit,
        condicionIva: query.data.condicionIva as CondicionIva,
        domicilio: query.data.domicilio ?? '',
        ingresosBrutos: query.data.ingresosBrutos ?? '',
        inicioActividades: query.data.inicioActividades
          ? query.data.inicioActividades.slice(0, 10)
          : '',
      });
    }
  }, [query.data, reset]);

  const save = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiFetch<Company>('/empresa', { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: () => {
      toast.success('Datos de la empresa guardados');
      qc.invalidateQueries({ queryKey: ['empresa'] });
    },
  });

  if (!canRead) {
    return <p className="text-red-600">No tenes permiso para ver esta seccion.</p>;
  }

  const onSubmit = async (values: FormValues) => {
    const payload: Record<string, unknown> = { ...values };
    if (!payload.inicioActividades) delete payload.inicioActividades;
    if (!payload.domicilio) delete payload.domicilio;
    if (!payload.ingresosBrutos) delete payload.ingresosBrutos;
    try {
      await save.mutateAsync(payload);
    } catch (err) {
      handleFormError(err, setError);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Datos de la empresa</h1>
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Configuracion fiscal</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="razonSocial">Razon social *</Label>
                <Input id="razonSocial" disabled={!canUpdate} {...register('razonSocial')} />
                <FieldError message={errors.razonSocial?.message} />
              </div>
              <div>
                <Label htmlFor="cuit">CUIT *</Label>
                <Input id="cuit" disabled={!canUpdate} {...register('cuit')} />
                <FieldError message={errors.cuit?.message} />
              </div>
              <div>
                <Label htmlFor="condicionIva">Condicion IVA *</Label>
                <Select id="condicionIva" disabled={!canUpdate} {...register('condicionIva')}>
                  {Object.entries(condicionIvaLabels).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ingresosBrutos">Ingresos Brutos</Label>
                <Input id="ingresosBrutos" disabled={!canUpdate} {...register('ingresosBrutos')} />
              </div>
              <div>
                <Label htmlFor="inicioActividades">Inicio de actividades</Label>
                <Input
                  id="inicioActividades"
                  type="date"
                  disabled={!canUpdate}
                  {...register('inicioActividades')}
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="domicilio">Domicilio</Label>
                <Input id="domicilio" disabled={!canUpdate} {...register('domicilio')} />
              </div>
            </div>
            {canUpdate && (
              <div className="flex justify-end border-t border-gray-100 pt-4">
                <Button type="submit" loading={isSubmitting || save.isPending}>
                  Guardar
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
