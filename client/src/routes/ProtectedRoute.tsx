import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/api/auth';
import type { AccessModuleKey, AccessModuleLevel } from '@/api/accessProfiles';
import { AccessDeniedPage } from '@/pages/AccessDeniedPage';

function hasRequiredModuleLevel(current: AccessModuleLevel | undefined, required: AccessModuleLevel): boolean {
  if (!current) return false;
  if (required === 'operate') return true;
  return current === 'approve';
}

/**
 * Bloqueia acesso a rotas filhas se não houver sessão autenticada.
 * Guarda a rota de origem em `location.state.from` para redirecionar de
 * volta após o login.
 */
export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">Carregando...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

/**
 * Bloqueia acesso a rotas filhas se o usuário autenticado não tiver um dos
 * `roles` permitidos. Usa isso APENAS para esconder/ajustar a UI — a
 * autorização de verdade continua sendo sempre a da API (`authorize()` no
 * backend), nunca confiar só nesta checagem client-side.
 */
export function RoleRoute({ roles }: { roles: UserRole[] }) {
  const { hasRole } = useAuth();

  if (!hasRole(...roles)) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}

/**
 * Guard de rota por módulo de perfil de acesso (UC-34/UC-35). Bloqueia a
 * navegação direta por URL a um módulo fora do perfil do usuário, exibindo
 * a tela "Acesso Negado" (não a página do módulo — nunca tenta renderizar
 * dados parciais).
 *
 * Regras de liberação (mesma lógica de `hasModuleAccess`, ver
 * `AuthContext`):
 * - `role = admin` sempre libera (nunca bloqueado por perfil de área, §3);
 * - `permissionsFetchFailed = true` (fallback de segurança de rede/500)
 *   também libera — nunca trava o usuário por um bug de infraestrutura,
 *   documentado em `AuthContext`;
 * - caso contrário, exige o módulo presente no mapa de permissões
 *   resolvido (`GET /api/auth/me/permissions`).
 */
export function ModuleRoute({ module, level = 'operate' }: { module: AccessModuleKey; level?: AccessModuleLevel }) {
  const { hasModuleAccess, hasRole, permissions, permissionsFetchFailed, isPermissionsLoading } = useAuth();

  if (isPermissionsLoading) {
    return <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">Carregando...</div>;
  }

  if (!hasModuleAccess(module) && !permissionsFetchFailed) {
    return <AccessDeniedPage variant="accessDenied" />;
  }

  if (!permissionsFetchFailed && !hasRole('admin') && !hasRequiredModuleLevel(permissions?.[module], level)) {
    return <AccessDeniedPage variant="accessDenied" />;
  }

  return <Outlet />;
}

/**
 * Variante de `ModuleRoute` que libera acesso se o usuário tiver QUALQUER
 * um dos módulos em `modules` (OR, não AND) — usado por `/reports`, onde a
 * página se auto-filtra por aba conforme o módulo
 * (`relatorios.producao`/`relatorios.compras`/`relatorios.custos`), então a
 * rota só precisa bloquear quem não tem acesso a nenhum dos três.
 */
export function AnyModuleRoute({ modules }: { modules: AccessModuleKey[] }) {
  const { hasModuleAccess, permissionsFetchFailed, isPermissionsLoading } = useAuth();

  if (isPermissionsLoading) {
    return <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">Carregando...</div>;
  }

  if (!modules.some((module) => hasModuleAccess(module)) && !permissionsFetchFailed) {
    return <AccessDeniedPage variant="accessDenied" />;
  }

  return <Outlet />;
}
