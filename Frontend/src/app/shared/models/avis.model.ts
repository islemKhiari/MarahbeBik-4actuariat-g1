import { MaisonResponse } from './hebergement.model';

export type StatutAvis = 'PUBLIE' | 'EN_ATTENTE' | 'MASQUE' | 'REJETE';
export type StatutSignalement = 'EN_ATTENTE' | 'TRAITE' | 'REJETE';

export interface AvisRequestDTO {
  reservationId: number;
  voyageurId: string;
  proprietaireId: string;
  note: number;
  commentaire?: string;
}

export interface AvisUpdateDTO {
  voyageurId: string;
  note: number;
  commentaire?: string;
}

export interface AvisResponseDTO {
  id: number;
  reservationId: number;
  voyageurId: string;
  maisonId: number;
  proprietaireId: string;
  note: number;
  commentaire: string | null;
  statut: StatutAvis;
  dateCreation: string;
  dateModification: string | null;
  reponseContenu: string | null;
  dateReponse: string | null;
}

export interface AvisStatistiquesDTO {
  produitId: number;
  nombreAvis: number;
  moyenne: number;
  repartitionNotes: Record<string, number>;
}

export interface AvisTendanceDTO {
  date: string;
  nombreAvis: number;
  moyenne: number;
}

export type PeriodeTendanceAvis = '7j' | '30j' | '90j';

export interface AvisDetailResponseDTO {
  avis: AvisResponseDTO;
  maison: MaisonResponse | null;
}

export interface SignalementRequestDTO {
  signaleurId: string;
  motif: string;
}

export interface SignalementResponseDTO {
  id: number;
  avisId: number;
  signaleurId: string;
  motif: string;
  statut: StatutSignalement;
  dateSignalement: string;
}

export interface ReponseRequestDTO {
  proprietaireId: string;
  reponseContenu: string;
}

export interface ReservationEligibleDTO {
  reservationId: number;
  voyageurId: string;
  maisonId: number;
  dateFinSejour: string;
}
