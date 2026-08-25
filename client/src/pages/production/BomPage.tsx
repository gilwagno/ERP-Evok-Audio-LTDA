import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, GitBranch, Search } from 'lucide-react';

import * as bomApi from '@/api/bom';
import * as productsApi from '@/api/products';
import { extractApiErrorMessage } from '@/api/httpClient';
import { formatCurrency } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { SelectNative } from '@/components/ui/select-native';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { TableSkeletonRows } from '@/components/TableSkeletonRows';
import { Pagination } from '@/components/Pagination';

/** `<input>` vazio ('') vira "sem perda" (0%), não erro de validação nem `NaN` silencioso. */
const emptyStringToUndefined = (value: unknown) => (value === '' ? undefined : value);

const bomItemSchema = z.object({
  component_product_id: z.coerce.number().int().positive('Selecione um componente.'),
  quantity: z.coerce.number().positive('Quantidade deve ser maior que zero.'),
  scrap_percentage: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().min(0, 'Perda não pode ser negativa.').max(100, 'Perda não pode passar de 100%.').optional(),
  ),
});

const bomSchema = z.object({
  product_id: z.coerce.number().int().positive('Selecione o produto acabado.'),
  items: z.array(bomItemSchema).min(1, 'Adicione ao menos um componente.'),
});

type BomFormInput = z.input<typeof bomSchema>;
type BomFormData = z.output<typeof bomSchema>;

const BOM_STATUS: Record<bomApi.BomStatus, { label: string; variant: 'success' | 'secondary' | 'warning' }> = {
  active: { label: 'Ativa', variant: 'success' },
  draft: { label: 'Rascunho', variant: 'warning' },
  inactive: { label: 'Inativa', variant: 'secondary' },
  superseded: { label: 'Substituída', variant: 'secondary' },
};

/** `FE4`: estrutura de produto (BOM) — criar e explodir. */
export default function BomPage() {
  const { hasRole } = useAuth();
  const canWrite = hasRole('admin', 'operator');
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [productSearch, setProductSearch] = React.useState('');
  const [debouncedProductSearch, setDebouncedProductSearch] = React.useState('');
  const [explodedBom, setExplodedBom] = React.useState<bomApi.Bom | null>(null);
  const [exploded, setExploded] = React.useState<bomApi.ExplodedComponent[] | null>(null);
  const [explosionCost, setExplosionCost] = React.useState<number | null>(null);
  const [explosionQuantity, setExplosionQuantity] = React.useState('1');
  const [isExploding, setIsExploding] = React.useState(false);
  const [explosionError, setExplosionError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedProductSearch(productSearch.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [productSearch]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['boms', page],
    queryFn: () => bomApi.listBoms({ limit: 20, page }),
  });
  const { data: products, isLoading: isLoadingProducts } = useQuery({
    queryKey: ['bom-products', debouncedProductSearch],
    queryFn: () => productsApi.listProducts({ search: debouncedProductSearch || undefined, limit: 50 }),
    enabled: open,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BomFormInput, unknown, BomFormData>({
    resolver: zodResolver(bomSchema),
    defaultValues: { items: [{ component_product_id: undefined, quantity: 1, scrap_percentage: undefined }] as never },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const createMutation = useMutation({
    mutationFn: bomApi.createBom,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boms'] });
      setOpen(false);
      setProductSearch('');
      reset({ product_id: undefined, items: [{ component_product_id: undefined, quantity: 1, scrap_percentage: undefined }] } as never);
      setFormError(null);
    },
    onError: (error) => setFormError(extractApiErrorMessage(error)),
  });

  async function handleExplode(bom: bomApi.Bom) {
    const quantity = Number(explosionQuantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setExplosionError('Informe uma quantidade maior que zero.');
      return;
    }

    setExplodedBom(bom);
    setExploded(null);
    setExplosionCost(null);
    setExplosionError(null);
    setIsExploding(true);
    try {
      const result = await bomApi.explodeBom(bom.id, quantity);
      setExploded(result.components);
      setExplosionCost(result.total_cost);
    } catch (error) {
      setExplosionError(extractApiErrorMessage(error, 'Não foi possível explodir a estrutura.'));
    } finally {
      setIsExploding(false);
    }
  }

  function closeExplosion() {
    setExplodedBom(null);
    setExploded(null);
    setExplosionCost(null);
    setExplosionError(null);
    setIsExploding(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-xl border bg-gradient-to-r from-brand/10 via-brand/5 to-transparent p-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <GitBranch className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">Estrutura de produto (BOM)</h1>
            <p className="text-sm text-muted-foreground">Componentes e revisões usados na fabricação de cada produto.</p>
          </div>
        </div>
        {canWrite && (
          <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen);
              if (!nextOpen) {
                setProductSearch('');
                setFormError(null);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus /> Nova estrutura
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Nova estrutura de produto</DialogTitle>
              </DialogHeader>
              <form className="flex flex-col gap-3" onSubmit={handleSubmit((values) => createMutation.mutate(values))} noValidate>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="bom-product-search">Buscar produto</Label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="bom-product-search"
                      className="pl-9"
                      placeholder="Código ou nome do produto..."
                      value={productSearch}
                      onChange={(event) => setProductSearch(event.target.value)}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">A lista traz até 50 resultados da busca atual.</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="product_id">Produto acabado</Label>
                  <SelectNative id="product_id" {...register('product_id')} defaultValue="" disabled={isLoadingProducts}>
                    <option value="" disabled>
                      {isLoadingProducts ? 'Buscando produtos...' : 'Selecione...'}
                    </option>
                    {products?.data.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.code} — {product.name}
                      </option>
                    ))}
                  </SelectNative>
                  {errors.product_id && <p className="text-sm text-destructive">{errors.product_id.message}</p>}
                </div>

                <div className="flex flex-col gap-2">
                  <Label>Componentes</Label>
                  {fields.map((field, index) => {
                    const itemErrors = errors.items?.[index];
                    return (
                      <div key={field.id} className="flex flex-col gap-1">
                        <div className="flex items-end gap-2">
                          <div className="flex-1">
                            <Label htmlFor={`items.${index}.component_product_id`} className="sr-only">
                              Componente
                            </Label>
                            <SelectNative
                              id={`items.${index}.component_product_id`}
                              aria-label="Componente"
                              {...register(`items.${index}.component_product_id`)}
                              defaultValue=""
                              disabled={isLoadingProducts}
                            >
                              <option value="" disabled>
                                {isLoadingProducts ? 'Buscando produtos...' : 'Componente...'}
                              </option>
                              {products?.data.map((product) => (
                                <option key={product.id} value={product.id}>
                                  {product.code} — {product.name}
                                </option>
                              ))}
                            </SelectNative>
                          </div>
                          <Input
                            type="number"
                            step="any"
                            placeholder="Qtd."
                            aria-label="Quantidade do componente"
                            className="w-24"
                            {...register(`items.${index}.quantity`)}
                          />
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            max="100"
                            placeholder="Perda %"
                            aria-label="Perda percentual do componente"
                            className="w-24"
                            {...register(`items.${index}.scrap_percentage`)}
                          />
                          <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length === 1} aria-label="Remover componente">
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                        {itemErrors?.component_product_id && (
                          <p className="text-sm text-destructive">{itemErrors.component_product_id.message}</p>
                        )}
                        {itemErrors?.quantity && <p className="text-sm text-destructive">{itemErrors.quantity.message}</p>}
                        {itemErrors?.scrap_percentage && (
                          <p className="text-sm text-destructive">{itemErrors.scrap_percentage.message}</p>
                        )}
                      </div>
                    );
                  })}
                  {errors.items?.message && <p className="text-sm text-destructive">{errors.items.message}</p>}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ component_product_id: undefined, quantity: 1, scrap_percentage: undefined } as never)}
                  >
                    <Plus className="size-3" /> Adicionar componente
                  </Button>
                </div>

                {formError && <p className="text-sm text-destructive">{formError}</p>}
                <DialogFooter>
                  <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
                    {isSubmitting ? 'Salvando...' : 'Criar estrutura'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="explosion-quantity">Quantidade para explosão</Label>
          <Input
            id="explosion-quantity"
            type="number"
            min="0.000001"
            step="any"
            className="w-44"
            value={explosionQuantity}
            onChange={(event) => setExplosionQuantity(event.target.value)}
          />
        </div>
        <p className="pb-2 text-xs text-muted-foreground">A quantidade é aplicada ao abrir a explosão de uma estrutura.</p>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Produto acabado</TableHead>
            <TableHead>Revisão</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableSkeletonRows columns={4} />}
          {isError && (
            <TableRow>
              <TableCell colSpan={4} className="text-center text-destructive">
                Não foi possível carregar as estruturas. Tente novamente.
              </TableCell>
            </TableRow>
          )}
          {data?.data.map((bom) => {
            const status = BOM_STATUS[bom.status];
            return (
              <TableRow key={bom.id} className="hover:bg-accent/50">
                <TableCell>{bom.product?.name ?? bom.product_id}</TableCell>
                <TableCell>{bom.revision ?? '-'}</TableCell>
                <TableCell>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </TableCell>
                <TableCell>
                  <Button size="sm" variant="outline" onClick={() => handleExplode(bom)}>
                    Ver explosão
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
          {!isLoading && !isError && data?.data.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="text-center text-muted-foreground">
                Nenhuma estrutura cadastrada.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <Pagination pagination={data?.pagination} onPageChange={setPage} />

      <Dialog open={Boolean(explodedBom)} onOpenChange={(nextOpen) => !nextOpen && closeExplosion()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Explosão — {explodedBom?.product?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Quantidade solicitada: {explosionQuantity}</p>
          {isExploding && <p className="text-sm text-muted-foreground">Calculando explosão...</p>}
          {explosionError && <p className="text-sm text-destructive">{explosionError}</p>}
          {!isExploding && !explosionError && (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Componente</TableHead>
                    <TableHead className="text-right">Qtd. necessária</TableHead>
                    <TableHead className="text-right">Custo unit.</TableHead>
                    <TableHead className="text-right">Custo total</TableHead>
                    <TableHead className="text-right">Em estoque</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exploded?.map((component) => {
                    const short = component.stock_available < component.quantity;
                    return (
                      <TableRow key={component.component_id}>
                        <TableCell>{component.component_name ?? component.component_id}</TableCell>
                        <TableCell className="text-right">{component.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(component.unit_cost)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(component.total_cost)}</TableCell>
                        <TableCell className={`text-right ${short ? 'font-medium text-destructive' : ''}`}>
                          {component.stock_available}
                          {short && ' (insuficiente)'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {exploded?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        Sem componentes.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              {explosionCost !== null && (
                <p className="text-right text-sm font-medium">Custo total da produção: {formatCurrency(explosionCost)}</p>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
