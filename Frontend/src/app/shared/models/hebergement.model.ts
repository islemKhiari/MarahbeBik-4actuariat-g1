export type TypeChambre = 'SIMPLE' | 'DOUBLE' | 'SUITE' | 'FAMILIALE';

export type TypeEquipement =
  | 'PETIT_DEJEUNER'
  | 'DEMI_PENSION'
  | 'TOUT_COMPRIS'
  | 'PISCINE'
  | 'PARKING'
  | 'SALLE_DE_SPORT';

export interface EquipementResponse {
  id: number;
  type: TypeEquipement;
  supplement: number;
}

export interface ChambreResponse {
  id: number;
  maisonId: number;
  nom: string;
  type: TypeChambre;
  capacite: number;
  dateDebut: string | null;
  dateFin: string | null;
  prixParNuit: number;
  equipements: EquipementResponse[];
}

export interface MaisonResponse {
  id: number;
  nom: string;
  description: string;
  ville: string;
  adresse: string;
  photos: string[];
  proprietaireId: string;
  chambres: ChambreResponse[];
}

export interface MaisonRequest {
  nom: string;
  description?: string;
  ville: string;
  adresse: string;
  photos?: string[];
  proprietaireId: string;
}

export interface ChambreRequest {
  nom: string;
  type: TypeChambre;
  capacite: number;
  dateDebut?: string | null;
  dateFin?: string | null;
  prixParNuit: number;
  equipementIds?: number[];
}

export interface EquipementRequest {
  type: TypeEquipement;
  supplement: number;
}

export interface MaisonSearchFilter {
  ville?: string;
  capacite?: number | null;
  budgetMax?: number | null;
}

export const TYPE_CHAMBRE_LABELS: Record<TypeChambre, string> = {
  SIMPLE: 'Chambre simple',
  DOUBLE: 'Chambre double',
  SUITE: 'Suite',
  FAMILIALE: 'Chambre familiale',
};

export const TYPE_EQUIPEMENT_META: Record<
  TypeEquipement,
  { label: string; icon: string }
> = {
  PETIT_DEJEUNER: { label: 'Petit-déjeuner inclus', icon: 'free_breakfast' },
  DEMI_PENSION: { label: 'Demi-pension', icon: 'restaurant' },
  TOUT_COMPRIS: { label: 'Tout compris', icon: 'all_inclusive' },
  PISCINE: { label: 'Piscine', icon: 'pool' },
  PARKING: { label: 'Parking privé', icon: 'local_parking' },
  SALLE_DE_SPORT: { label: 'Salle de sport', icon: 'fitness_center' },
};
