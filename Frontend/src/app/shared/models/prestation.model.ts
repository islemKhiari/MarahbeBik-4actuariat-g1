import { MaisonResponse } from './hebergement.model';
import { ReservationResponse } from './reservation.model';

export type CategoriePrestation =
  | 'RESTAURATION'
  | 'BIEN_ETRE'
  | 'SPORT'
  | 'CULTURE'
  | 'LOISIRS'
  | 'EXCURSION';

export type StatutReservationPrestation = 'CONFIRMEE' | 'ANNULEE';

export interface InfosPrestation {
  dureeMinutes: number | null;
  rendezVous: string | null;
  inclus: string | null;
  aPrevoir: string | null;
  photos: string[];
}

export type Environnement = 'INTERIEUR' | 'EXTERIEUR' | 'MIXTE';

export interface PrestationDTO {
  environnement?: Environnement | null;
  alertesMeteo?: string[];
  infos?: InfosPrestation;
  id: number;
  titre: string;
  description: string;
  prix: number;
  date: string;
  capaciteMax: number;
  hebergementId: number;
  categorie: CategoriePrestation;
  active: boolean;
  autresHoraires: string[];
  creneaux?: Creneau[];
  delaiAnnulationMinutes: number;
  delaiAnnulationMois?: number | null;
  delaiModificationMinutes: number;
  maxInvites: number | null;
  ouverteParHote?: boolean;
  motifSuspension?: string | null;
}

export interface Creneau {
  date: string;
  placesRestantes: number;
  motif: string | null;
  limiteAnnulation: string;
  limiteModification: string;
}

export interface ChoixSejour {
  maxInvites: number;
  id: number;
  hebergementId: number;
  dateArrivee: string;
  dateDepart: string;
  nombreVoyageurs: number | null;
  voyageurs: string[];
  statut: string;
  motif: string | null;
  creneaux: Creneau[];
}

export type SejourCatalogue = Pick<ChoixSejour, 'id' | 'hebergementId' | 'dateArrivee' | 'dateDepart' |
  'nombreVoyageurs'> & { activitesDisponibles: number };

export interface DemandePrestation {
  revision?: number;
  prestationId: number;
  reservationSejourId: number;
  creneau: string;
  nombrePlaces: number;
  prixUnitaire?: number | null;
  participants?: string[];
  invites?: string[];
}

export interface OffreHote {
  prestation: PrestationDTO;
  reservations: Pick<ReservationPrestationDTO, 'nomVoyageur' | 'invites' | 'participants' | 'nombrePlaces' |
    'creneau' | 'prixTotal' | 'statut' | 'terminee'>[];
}

export type FormulaireOffre = Omit<PrestationDTO, 'id' | 'creneaux'>;

export interface PrestationDetailResponse {
  prestation: PrestationDTO;
  hebergement: Partial<MaisonResponse> | null;
}

export interface ReservationPrestationDTO extends DemandePrestation {
  id: number;
  photo?: string | null;
  rendezVous?: string | null;
  dureeMinutes?: number | null;
  debutUtc?: string | null;
  finUtc?: string | null;
  enCours?: boolean;
  titre: string;
  hebergementId: number;
  nomVoyageur: string | null;
  prixUnitaire: number | null;
  prixTotal: number | null;
  dateReservation: string;
  statut: StatutReservationPrestation;
  maximumPlaces: number;
  participants: string[];
  tarifModification: number;
  invites: string[];
  motifModification: string | null;
  arriveeLe: string | null;
  historique: {instantAction: string; action: string; horaire: string; places: number; externes: number; montant: number | null}[];
  modifiable: boolean;
  annulable: boolean;
  terminee: boolean;
  limiteAnnulation: string;
  limiteModification: string;
}

export interface ReservationPrestationDetailResponse {
  reservation: ReservationPrestationDTO;
  prestation: PrestationDTO;
  sejour: Pick<ReservationResponse, 'identifiant' | 'identifiantHebergement' | 'identifiantVoyageur' |
    'dateArrivee' | 'dateDepart' | 'statut'> | null;
}

export interface CategoriePrestationMeta {
  value: CategoriePrestation;
  label: string;
  icon: string;
  color: string;
  bgColor: string;
  image: string;
  description: string;
}

export const CATEGORIES_PRESTATION: CategoriePrestationMeta[] = [
  {
    value: 'RESTAURATION',
    label: 'Restauration',
    icon: 'restaurant',
    color: '#B55432',
    bgColor: '#FDF1EC',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
    description: 'Tables d’hôtes, gastronomie tunisienne & ateliers culinaires',
  },
  {
    value: 'BIEN_ETRE',
    label: 'Bien-être',
    icon: 'spa',
    color: '#1D8A82',
    bgColor: '#E6F5F3',
    image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=80',
    description: 'Hammam traditionnel, soins aux huiles d’olive & détente',
  },
  {
    value: 'SPORT',
    label: 'Sport',
    icon: 'surfing',
    color: '#0E6BA8',
    bgColor: '#E8F4FA',
    image: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=900&q=80',
    description: 'Kayak, plongée, randonnée & activités de plein air',
  },
  {
    value: 'CULTURE',
    label: 'Culture',
    icon: 'museum',
    color: '#6B4C9A',
    bgColor: '#F3EEFA',
    image: 'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=900&q=80',
    description: 'Visites de médinas, poterie, artisanat & patrimoine',
  },
  {
    value: 'LOISIRS',
    label: 'Loisirs',
    icon: 'celebration',
    color: '#B76E00',
    bgColor: '#FFF5E0',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    description: 'Soirées acoustiques, balades au coucher du soleil & moments partagés',
  },
  {
    value: 'EXCURSION',
    label: 'Excursion',
    icon: 'explore',
    color: '#2D6A4F',
    bgColor: '#E9F5EE',
    image: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=900&q=80',
    description: 'Escapades sahariennes, sorties en mer & circuits guidés',
  },
];

export function getCategorieMeta(categorie: string): CategoriePrestationMeta {
  return (
    CATEGORIES_PRESTATION.find((c) => c.value === categorie) ??
    CATEGORIES_PRESTATION[0]
  );
}
