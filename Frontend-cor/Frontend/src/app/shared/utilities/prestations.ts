import type { HttpErrorResponse } from '@angular/common/http';
import type { ChoixSejour, Creneau, PrestationDTO } from '../models/prestation.model';

export function choixInitial(sejours: ChoixSejour[], souhaite?: number) {
  const compatibles = sejours.filter(s => !s.motif);
  return compatibles.length === 1 ? compatibles[0] : compatibles.find(s => s.id === souhaite);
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
