import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';

import * as itemsApi from '@/api/items';
import { translateApiError } from '@/lib/translateApiError';
import { DidacticAlert } from '@/components/DidacticAlert';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { SelectNative } from '@/components/ui/select-native';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { TableSkeletonRows } from '@/components/TableSkeletonRows';
import { Pagination } from '@/components/Pagination';

/**
 * Os 5 tipos do item mestre, separados pelo papel que cumprem:
 *
 * - **Engenharia** — entram em BOM, MRP e ordem de produção.
 * - **Suprimentos/Patrimônio** — existem no catálogo só para o ciclo de
 *   compra/estoque (requisição → pedido → recebimento → AP). NUNCA entram em
 *   estrutura de produto — o backend recusa com 422 `G1-BOM-TIPO-NAO-PRODUTIVO`
 *   (`server/src/services/bomService.ts`) — e, no caso do ativo imobilizado,
 *   o bem físico (manutenção, depreciação, QR) é cadastrado em
 *   Patrimônio → Ativos, não aqui.
 */
const ENGINEERING_ITEM_TYPES: itemsApi.ItemType[] = ['MATERIA_PRIMA', 'SUBCONJUNTO', 'PRODUTO_ACABADO'];
const SUPPLY_ITEM_TYPES: itemsApi.ItemType[] = ['USO_E_CONSUMO', 'ATIVO_IMOBILIZADO'];
const ITEM_TYPES: itemsApi.ItemType[] = [...ENGINEERING_ITEM_TYPES, ...SUPPLY_ITEM_TYPES];

// Movido para `@/api/items` em 2026-08-12 (o `ItemSearchSelect` também
// precisa dele); re-exportado aqui para os importadores existentes.
export const ITEM_TYPE_LABEL = itemsApi.ITEM_TYPE_LABEL;

const SUPPLY_TYPE_NOTICE: Partial<Record<itemsApi.ItemType, string>> = {
  USO_E_CONSUMO:
    'Item de uso e consumo (MRO): serve ao ciclo de compras e estoque (graxa, EPI, peça de reposição). '
    + 'Não entra em BOM nem em MRP de produção — reposição é feita por requisição de compra.',
  ATIVO_IMOBILIZADO:
    'Atenção: isto cria apenas o item de compra/estoque do bem. O ativo em si — para manutenção, '
    + 'depreciação e QR Code — deve ser cadastrado em Patrimônio → Ativos. Este item não entra em BOM.',
};

const ITEM_STATUSES = ['ATIVO', 'INATIVO', 'BLOQUEADO'] as const;

const createItemSchema = z.object({
  codigo: z.string().trim().min(1, 'Informe o código.'),
  descricao: z.string().trim().min(1, 'Informe a descrição.'),
  tipo: z.enum(['MATERIA_PRIMA', 'SUBCONJUNTO', 'PRODUTO_ACABADO', 'USO_E_CONSUMO', 'ATIVO_IMOBILIZADO']),
  unidade: z.string().trim().min(1, 'Informe a unidade (ex.: UN, KG).'),
  estoque_seguranca: z.coerce.number().min(0).optional(),
  lote_minimo: z.coerce.number().min(0).optional(),
  lead_time_dias: z.coerce.number().int().min(0).optional(),
  custo_padrao: z.coerce.number().min(0).optional(),
});

type CreateItemFormData = z.infer<typeof createItemSchema>;

/**
 * `/products/items` — cadastro mestre canônico (`Item`, núcleo do MRP,
 * `CLAUDE.md` §4 "Item Core Intocado + Extensões"), distinto do legado
 * `/products` (`Product`). Lista/busca/filtra os 5 tipos de item; o
 * detalhe (edição, ficha técnica Thiele-Small, fornecedores, estrutura/BOM)
 * fica em `ItemMasterDetailPage` (`/products/items/:codigo`).
 *
 * Constrói apenas o que `GET /api/items` suporta de fato (ver `docs/arquitetura/API.md`
 * §31): busca por `codigo`/`descricao`, filtro por `tipo`/`status`,
 * paginação. Não há endpoint de exclusão física — apenas inativação, feita
 * na tela de detalhe.
 */
export default function ItemMasterPage() {
  const { hasRole } = useAuth();
  const canWrite = hasRole('admin', 'operator');
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState('');
  const [tipoFilter, setTipoFilter] = React.useState<itemsApi.ItemType | ''>('');
  const [statusFilter, setStatusFilter] = React.useState<(typeof ITEM_STATUSES)[number] | ''>('');
  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [formError, setFormError] = React.useState<ReturnType<typeof translateApiError> | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['items-master', search, tipoFilter, statusFilter, page],
    queryFn: () =>
      itemsApi.listItems({
        search: search || undefined,
        tipo: tipoFilter || undefined,
        status: statusFilter || undefined,
        limit: 20,
        page,
      } as itemsApi.ItemListParams & { tipo?: string; status?: string }),
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateItemFormData>({
    resolver: zodResolver(createItemSchema),
    defaultValues: { tipo: 'MATERIA_PRIMA' },
  });
  const tipoSelecionado = watch('tipo');
  const supplyNotice = SUPPLY_TYPE_NOTICE[tipoSelecionado];

  const createMutation = useMutation({
    mutationFn: (values: CreateItemFormData) => itemsApi.createItem(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items-master'] });
      setCreateOpen(false);
      reset({ tipo: 'MATERIA_PRIMA' });
      setFormError(null);
    },
    onError: (error) => setFormError(translateApiError(error, 'Não foi possível criar o item')),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Item Mestre</h1>
          <p className="text-sm text-muted-foreground">
            Cadastro canônico (<code className="text-xs">Item</code>) usado por BOM, MRP e rastreabilidade.
          </p>
        </div>
        {canWrite && (
          <Dialog
            open={createOpen}
            onOpenChange={(open) => {
              setCreateOpen(open);
              if (!open) {
                reset({ tipo: 'MATERIA_PRIMA' });
                setFormError(null);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus /> Novo item
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo item mestre</DialogTitle>
              </DialogHeader>
              <form className="flex flex-col gap-3" onSubmit={handleSubmit((values) => createMutation.mutate(values))} noValidate>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="codigo">Código</Label>
                    <Input id="codigo" {...register('codigo')} />
                    {errors.codigo && <p className="text-sm text-destructive">{errors.codigo.message}</p>}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tipo">Tipo</Label>
                    <SelectNative id="tipo" {...register('tipo')}>
                      <optgroup label="Engenharia — entra em BOM e MRP">
                        {ENGINEERING_ITEM_TYPES.map((value) => (
                          <option key={value} value={value}>
                            {ITEM_TYPE_LABEL[value]}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Suprimentos / Patrimônio — não entra em BOM">
                        {SUPPLY_ITEM_TYPES.map((value) => (
                          <option key={value} value={value}>
                            {ITEM_TYPE_LABEL[value]}
                          </option>
                        ))}
                      </optgroup>
                    </SelectNative>
                  </div>
                </div>
                {supplyNotice && (
                  <p
                    role="alert"
                    className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400"
                  >
                    {supplyNotice}
                  </p>
                )}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="descricao">Descrição</Label>
                  <Input id="descricao" {...register('descricao')} />
                  {errors.descricao && <p className="text-sm text-destructive">{errors.descricao.message}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="unidade">Unidade</Label>
                    <Input id="unidade" placeholder="UN, KG, PC..." {...register('unidade')} />
                    {errors.unidade && <p className="text-sm text-destructive">{errors.unidade.message}</p>}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="custo_padrao">Custo padrão</Label>
                    <Input id="custo_padrao" type="number" step="any" {...register('custo_padrao')} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  O estoque é atualizado por movimentações e contagens de inventário após o cadastro do item.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="estoque_seguranca">Estoque de segurança</Label>
                    <Input id="estoque_seguranca" type="number" step="any" {...register('estoque_seguranca')} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="lote_minimo">Lote mínimo</Label>
                    <Input id="lote_minimo" type="number" step="any" {...register('lote_minimo')} />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 max-w-xs">
                  <Label htmlFor="lead_time_dias">Lead time (dias)</Label>
                  <Input id="lead_time_dias" type="number" {...register('lead_time_dias')} />
                </div>
                {formError && <DidacticAlert error={formError} />}
                <DialogFooter>
                  <Button type="submit" disabled={isSubmitting || createMutation.isPending}>
                    {isSubmitting || createMutation.isPending ? 'Salvando...' : 'Criar item'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Buscar itens por código ou descrição"
          placeholder="Buscar por código ou descrição..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="max-w-sm"
        />
        <Label htmlFor="tipo-filter" className="text-sm text-muted-foreground">
          Tipo
        </Label>
        <SelectNative
          id="tipo-filter"
          className="w-56"
          value={tipoFilter}
          onChange={(event) => {
            setTipoFilter(event.target.value as itemsApi.ItemType | '');
            setPage(1);
          }}
        >
          <option value="">Todos os tipos</option>
          {ITEM_TYPES.map((value) => (
            <option key={value} value={value}>
              {ITEM_TYPE_LABEL[value]}
            </option>
          ))}
        </SelectNative>
        <Label htmlFor="status-filter" className="text-sm text-muted-foreground">
          Status
        </Label>
        <SelectNative
          id="status-filter"
          className="w-40"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as (typeof ITEM_STATUSES)[number] | '');
            setPage(1);
          }}
        >
          <option value="">Todos</option>
          {ITEM_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </SelectNative>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Descrição</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Unidade</TableHead>
            <TableHead>Estoque atual</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableSkeletonRows columns={6} />}
          {isError && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-destructive">
                Não foi possível carregar os itens. Tente novamente.
              </TableCell>
            </TableRow>
          )}
          {data?.data.map((item) => (
            <TableRow key={item.id} className="cursor-pointer hover:bg-accent/50">
              <TableCell className="p-0">
                <Link to={`/products/items/${encodeURIComponent(item.codigo)}`} className="block px-4 py-2 font-medium">
                  {item.codigo}
                </Link>
              </TableCell>
              <TableCell>
                <Link to={`/products/items/${encodeURIComponent(item.codigo)}`} className="block">
                  {item.descricao}
                </Link>
              </TableCell>
              <TableCell>
                <Badge variant="outline">{ITEM_TYPE_LABEL[item.tipo] ?? item.tipo}</Badge>
              </TableCell>
              <TableCell>{item.unidade}</TableCell>
              <TableCell>{Number(item.estoque_atual)}</TableCell>
              <TableCell>
                <Badge variant={item.status === 'ATIVO' ? 'success' : item.status === 'BLOQUEADO' ? 'warning' : 'secondary'}>
                  {item.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && !isError && data?.data.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                Nenhum item encontrado.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <Pagination pagination={data?.pagination} onPageChange={setPage} />
    </div>
  );
}
