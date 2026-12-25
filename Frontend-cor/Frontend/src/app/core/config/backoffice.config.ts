import { AppRole } from '../auth/auth.service';

export const ROLES = {
  ADMIN: 'ADMIN' as AppRole,
  HOTE: 'HOTE' as AppRole,
  VOYAGEUR: 'VOYAGEUR' as AppRole,
} as const;

export const ROLE_LABELS: Record<AppRole, string> = {
  ADMIN: 'Administrateur',
  HOTE: 'Propriétaire',
  VOYAGEUR: 'Voyageur',
};

export const ROLE_BADGE_CLASS: Record<AppRole, string> = {
  ADMIN: 'mb-role-admin',
  HOTE: 'mb-role-hote',
  VOYAGEUR: 'mb-role-voyageur',
};

export function getHomeRouteForRoles(roles: AppRole[]): string {
  if (roles.includes('ADMIN')) {
    return '/admin/dashboard';
  }
  if (roles.includes('HOTE')) {
    return '/proprietaire/dashboard';
  }
  return '/';
}

export const STATUT_AVIS_OPTIONS = [
  { value: 'PUBLIE', label: 'Publié' },
  { value: 'EN_ATTENTE', label: 'En attente' },
  { value: 'MASQUE', label: 'Masqué' },
  { value: 'REJETE', label: 'Rejeté' },
] as const;

export const STATUT_SIGNALEMENT_OPTIONS = [
  { value: 'EN_ATTENTE', label: 'En attente' },
  { value: 'TRAITE', label: 'Traité (avis masqué)' },
  { value: 'REJETE', label: 'Rejeté' },
] as const;

export const STATUT_RESERVATION_OPTIONS = [
  { value: 'CONFIRMEE', label: 'Confirmée' },
  { value: 'TERMINEE', label: 'Terminée' },
  { value: 'ANNULEE', label: 'Annulée' },
] as const;

export function formatDateFr(value: string | null | undefined, withTime = false): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  if (withTime) {
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

