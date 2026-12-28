import type { HttpErrorResponse } from '@angular/common/http';
import type { ChoixSejour, Creneau, PrestationDTO } from '../models/prestation.model';

export function choixInitial(sejours: ChoixSejour[], souhaite?: number) {
  const compatibles = sejours.filter(s => !s.motif);
  // Ne jamais basculer vers un autre séjour sans un choix explicite.
  if (souhaite) return compatibles.find(s => s.id === souhaite);
  return compatibles.length === 1 ? compatibles[0] : undefined;
}

// Les anciennes réponses comportent une date, sans état des places par horaire.
export function horairesConnus(p: PrestationDTO): p is PrestationDTO & { creneaux: Creneau[] } {
  return Array.isArray(p.creneaux) && p.creneaux.every(c =>
    c != null && typeof c.date === 'string' && Number.isInteger(c.placesRestantes) && c.placesRestantes >= 0
  );
}

export function prochain(p: PrestationDTO) {
  return horairesConnus(p) ? p.creneaux.find(c => !c.motif && c.placesRestantes > 0) : undefined;
}

export function dateCatalogue(p: PrestationDTO) {
  return horairesConnus(p) ? prochain(p)?.date ?? '9999' : p.date || '9999';
}

export function duree(minutes?: number | null) {
  if (!minutes) return '';
  if (minutes < 60) return minutes + ' min';
  const reste = minutes % 60;
  return Math.floor(minutes / 60) + ' h' + (reste ? ' ' + String(reste).padStart(2,'0') : '');
}

export function normaliser(texte: string) {
  return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function filtrerHoraires(p: PrestationDTO, date: string, places: number | null): PrestationDTO | null {
  if (!date && !places) return p;
  if (!horairesConnus(p)) return null;
  const creneaux = p.creneaux.filter(c =>
    (!date || c.date.slice(0, 10) === date) &&
    (!places || (!c.motif && c.placesRestantes >= places)));
  return creneaux.length ? { ...p, creneaux } : null;
}

export function photoValide(url: string): boolean {
  if (!url || url.length > 1024 || /[\s\\]/.test(url)) return false;
  if (/^\/assets\/prestations\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|avif|webp)$/i.test(url)) return true;
  try {
    const parsed = new URL(url);
    return /^https:\/\//i.test(url) && !!parsed.hostname && !parsed.username && !parsed.password;
  } catch { return false; }
}

export function montant(prix: number | null) {
  return prix == null ? 'Tarif non enregistré' :
    prix.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' TND';
}

export function messagePrestation(e: HttpErrorResponse): string {
  switch (e.status) {
    case 400: return 'Vérifiez les informations saisies et les horaires choisis.';
    case 401: return 'Connectez-vous pour continuer.';
    case 403: return 'Votre compte ne permet pas cette action.';
    case 404: return 'Cet élément est introuvable. Actualisez la page pour voir les disponibilités.';
    case 409: return typeof e.error?.motif === 'string' ? e.error.motif :
      'Les disponibilités ont changé. Vérifiez votre sélection.';
    default: return 'Nous ne pouvons pas traiter votre demande pour le moment. Réessayez dans quelques instants.';
  }
}

export function statutSejour(statut: string): string {
  const labels: Record<string, string> = {
    CONFIRMEE: 'Confirmé', ANNULEE: 'Annulé', TERMINEE: 'Terminé',
    REFUSEE: 'Refusé', REJETEE: 'Refusé', EN_ATTENTE: 'En attente',
    EN_ATTENTE_CONFIRMATION: 'En attente de confirmation'
  };
  return labels[statut] ?? 'En cours de traitement';
}
