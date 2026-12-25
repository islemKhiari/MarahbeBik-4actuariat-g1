export interface DestinationItem {
  name: string;
  region: string;
  tagline: string;
  image: string;
}

export const TUNISIAN_DESTINATIONS: DestinationItem[] = [
  {
    name: 'Sidi Bou Saïd',
    region: 'Grand Tunis',
    tagline: 'Bleu azur, jasmin & vue Méditerranée',
    image: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Djerba',
    region: 'Sud-Est',
    tagline: 'Plages dorées, menzels & douceur insulaire',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Hammamet',
    region: 'Cap Bon',
    tagline: 'Médina fortifiée, vergers d’agrumes & criques',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Tozeur',
    region: 'Djérid',
    tagline: 'Palmeraie millénaire & portes du Sahara',
    image: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Sousse',
    region: 'Sahel',
    tagline: 'Patrimoine UNESCO, ribat & bord de mer animé',
    image: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Tunis',
    region: 'Capitale',
    tagline: 'Dars historiques, souks & cafés authentiques',
    image: 'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=900&q=80',
  },
];

export const FALLBACK_STAY_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80';

export function formatCurrencyTND(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0 DT';
  }
  return `${Number(value).toLocaleString('fr-TN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} DT`;
}

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateTimeISO(date: Date): string {
  return date.toISOString().slice(0, 19);
}

export function nightsBetween(start: Date | string, end: Date | string): number {
  const s = new Date(start);
  const e = new Date(end);
  const diff = e.getTime() - s.getTime();
  return Math.max(0, Math.round(diff / (1000 * 60 * 60 * 24)));
}

export function extractErrorMessage(err: any, fallback = 'Une erreur est survenue. Veuillez réessayer.'): string {
  switch (err?.status) {
    case 0: return 'Connexion impossible. Vérifiez votre accès à Internet et réessayez.';
    case 400: return 'Vérifiez les informations saisies avant de réessayer.';
    case 401: return 'Connectez-vous pour continuer.';
    case 403: return 'Votre compte ne permet pas cette action.';
    case 404: return 'Cet élément est introuvable.';
    case 409: return 'Cette demande ne peut plus être effectuée. Actualisez la page.';
    case 502: case 503: case 504: return 'Service temporairement indisponible. Réessayez dans un instant.';
    default: return fallback;
  }
}
