export type StatutReservation = 'CONFIRMEE' | 'ANNULEE' | 'TERMINEE';

export interface InviteDTO {
  nomComplet: string;
  age: number;
}

export interface HistoriqueStatutResponse {
  identifiant: number;
  ancienStatut: StatutReservation | null;
  nouveauStatut: StatutReservation;
  modifieLe: string;
  modifiePar: string;
  motif: string | null;
}

export interface ReservationRequest {
  identifiantHebergement: number;
  identifiantChambre: number;
  dateArrivee: string;
  dateDepart: string;
  voyageurs: InviteDTO[];
  politiqueAnnulationId?: number | null;
}

export interface ReservationResponse {
  identifiant: number;
  identifiantHebergement: number;
  identifiantChambre: number;
  identifiantVoyageur: string;
  identifiantHote: string;
  dateArrivee: string;
  dateDepart: string;
  prixTotal: number;
  statut: StatutReservation;
  dateAnnulation: string | null;
  montantPenalite: number | null;
  politiqueAnnulationId: number | null;
  voyageurs: InviteDTO[];
  historique: HistoriqueStatutResponse[];
}

export interface ChangementStatutRequest {
  motif?: string;
}

export interface DisponibiliteResponse {
  identifiantChambre: number;
  dateArrivee: string;
  dateDepart: string;
  disponible: boolean;
}

export interface BlocResponse {
  identifiant: number;
  identifiantChambre: number;
  identifiantReservation: number | null;
  dateDebut: string;
  dateFin: string;
  motif: string;
}

export interface PolitiqueAnnulationResponse {
  identifiant: number;
  nom: string;
  delaiGratuitHeures: number;
  pourcentagePenalite: number;
  active: boolean;
}

export interface PolitiqueAnnulationRequest {
  nom: string;
  delaiGratuitHeures: number;
  pourcentagePenalite: number;
  active: boolean;
}

export type StatutJourCalendrier = 'LIBRE' | 'RESERVE' | 'BLOQUE';

export interface JourCalendrierResponse {
  date: string;
  statut: StatutJourCalendrier;
  identifiantReservation: number | null;
  motif: string | null;
}

export interface BlocRequest {
  identifiantChambre: number;
  dateDebut: string;
  dateFin: string;
  motif: string;
}
