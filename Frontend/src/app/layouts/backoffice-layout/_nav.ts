import { INavData } from '@coreui/angular';
import { AppRole } from '../../core/auth/auth.service';

export const ADMIN_NAV_ITEMS: INavData[] = [
  {
    name: 'Espace Administration',
    title: true,
  },
  {
    name: 'Tableau de bord',
    url: '/admin/dashboard',
    iconComponent: { name: 'cil-speedometer' },
  },
  {
    name: 'Supervision',
    title: true,
  },
  {
    name: 'Hébergements',
    url: '/admin/hebergements',
    iconComponent: { name: 'cil-home' },
  },
  {
    name: 'Prestations',
    url: '/admin/prestations',
    iconComponent: { name: 'cil-compass' },
  },
  {
    name: 'Réservations',
    url: '/admin/reservations',
    iconComponent: { name: 'cil-calendar' },
  },
  {
    name: 'Recommandations',
    url: '/admin/recommandations',
    iconComponent: { name: 'cil-lightbulb' },
  },
  {
    name: 'Qualité & Modération',
    title: true,
  },
  {
    name: 'Avis & Signalements',
    url: '/admin/avis',
    iconComponent: { name: 'cil-star' },
  },
];

export const PROPRIETAIRE_NAV_ITEMS: INavData[] = [
  {
    name: 'Espace Propriétaire',
    title: true,
  },
  {
    name: 'Tableau de bord',
    url: '/proprietaire/dashboard',
    iconComponent: { name: 'cil-speedometer' },
  },
  {
    name: 'Mes biens & offres',
    title: true,
  },
  {
    name: 'Mes hébergements',
    url: '/proprietaire/hebergements',
    iconComponent: { name: 'cil-home' },
  },
  {
    name: 'Mes prestations',
    url: '/proprietaire/prestations',
    iconComponent: { name: 'cil-compass' },
  },
  {
    name: 'Suivi voyageurs',
    title: true,
  },
  {
    name: 'Réservations reçues',
    url: '/proprietaire/reservations',
    iconComponent: { name: 'cil-calendar' },
  },
  {
    name: 'Calendrier',
    url: '/proprietaire/calendrier',
    iconComponent: { name: 'cil-calendar-check' },
  },
  {
    name: 'Avis sur mes biens',
    url: '/proprietaire/avis',
    iconComponent: { name: 'cil-comment-bubble' },
  },
];

export function getNavItemsForScope(scope: 'admin' | 'proprietaire', roles: AppRole[]): INavData[] {
  if (scope === 'admin' && roles.includes('ADMIN')) {
    return ADMIN_NAV_ITEMS;
  }
  if (scope === 'proprietaire' && roles.includes('HOTE')) {
    return PROPRIETAIRE_NAV_ITEMS;
  }
  return [];
}

