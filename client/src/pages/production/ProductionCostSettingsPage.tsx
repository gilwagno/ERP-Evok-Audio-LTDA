import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleDollarSign } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import * as productionCostSettingsApi from '@/api/productionCostSettings';
import { extractApiErrorMessage } from '@/api/httpClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectNative } from '@/components/ui/select-native';
import { Skeleton } from '@/components/ui/skeleton';

const BASIS_LABEL: Record<productionCostSettingsApi.OverheadCalculationBasis, string> = {
  material_labor: 'Material + mão de obra',
  labor_only: 'Somente mão de obra',
  material_only: 'Somente material',
};
const MAX_OVERHEAD_RATE_PERCENT = 999.999999;

const costSettingsSchema = z.object({
  overhead_calculation_basis: z.enum(['material_labor', 'labor_only', 'material_only']),
  overhead_rate_percent: z.coerce.number().min(0, 'Não pode ser negativo.').max(MAX_OVERHEAD_RATE_PERCENT, 'Máximo 999.999999%.'),
  default_labor_rate_per_hour: z.coerce.number().min(0, 'Não pode ser negativo.'),
});

type CostSettingsFormData = z.infer<typeof costSettingsSchema>;

const EMPTY_FORM: CostSettingsFormData = {
  overhead_calculation_basis: 'material_labor',
  overhead_rate_percent: 0,
  default_labor_rate_per_hour: 0,
};

function toNumber(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toFormValues(settings: productionCostSettingsApi.ProductionCostSettings | null | undefined): CostSettingsFormData {
  if (!settings) return EMPTY_FORM;
  return {
    overhead_calculation_basis: settings.overhead_calculation_basis,
    overhead_rate_percent: toNumber(settings.overhead_rate_percent),
    default_labor_rate_per_hour: toNumber(settings.default_labor_rate_per_hour),
  };
}

export default function ProductionCostSettingsPage() {
  const queryClient = useQueryClient();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['production-cost-settings'],
    queryFn: productionCostSettingsApi.getProductionCostSettings,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CostSettingsFormData>({
    resolver: zodResolver(costSettingsSchema),
    defaultValues: EMPTY_FORM,
  });

  React.useEffect(() => {
    if (!isLoading && !isError) {
      reset(toFormValues(data));
    }
  }, [data, isError, isLoading, reset]);

  const mutation = useMutation({
    mutationFn: productionCostSettingsApi.updateProductionCostSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(['production-cost-settings'], settings);
      setFormError(null);
      setSuccessMessage('Configuração de custeio salva.');
    },
    onError: (error) => {
      setSuccessMessage(null);
      setFormError(extractApiErrorMessage(error, 'Não foi possível salvar a configuração de custeio.'));
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-xl border bg-gradient-to-r from-brand/10 via-brand/5 to-transparent p-5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <CircleDollarSign className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold">Configuração de Custeio</h1>
          <p className="text-sm text-muted-foreground">Taxa padrão de mão de obra e rateio de overhead da produção.</p>
        </div>
      </div>

      {isError && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <span>Não foi possível carregar a configuração atual.</span>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-6">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-2/3" />
          </CardContent>
        </Card>
      ) : (
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={handleSubmit((values) => {
            setSuccessMessage(null);
            setFormError(null);
            mutation.mutate(values);
          })}
        >
          <Card>
            <CardHeader>
              <CardTitle>Parâmetros industriais</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="default_labor_rate_per_hour">Taxa padrão mão de obra (R$/h)</Label>
                <Input
                  id="default_labor_rate_per_hour"
                  type="number"
                  min="0"
                  step="0.01"
                  {...register('default_labor_rate_per_hour')}
                />
                {errors.default_labor_rate_per_hour && (
                  <p className="text-sm text-destructive">{errors.default_labor_rate_per_hour.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="overhead_rate_percent">Overhead (%)</Label>
                <Input
                  id="overhead_rate_percent"
                  type="number"
                  min="0"
                  max={MAX_OVERHEAD_RATE_PERCENT}
                  step="0.000001"
                  {...register('overhead_rate_percent')}
                />
                {errors.overhead_rate_percent && (
                  <p className="text-sm text-destructive">{errors.overhead_rate_percent.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="overhead_calculation_basis">Base do overhead</Label>
                <SelectNative id="overhead_calculation_basis" {...register('overhead_calculation_basis')}>
                  {Object.entries(BASIS_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </SelectNative>
                {errors.overhead_calculation_basis && (
                  <p className="text-sm text-destructive">{errors.overhead_calculation_basis.message}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {formError && <p className="text-sm text-destructive">{formError}</p>}
          {successMessage && <p className="text-sm text-success">{successMessage}</p>}

          <div>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Salvando...' : 'Salvar configuração'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
