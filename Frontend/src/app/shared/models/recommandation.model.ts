export interface PreferenceRequest {
  voyageurId: string;
  destination: string;
  budgetMin: number;
  budgetMax: number;
  typeHebergement: string;
}

export interface PreferenceResponse extends PreferenceRequest {
  idPreference: number;
  recommandationIds: number[];
}

export interface RecommandationRequest {
  idPreference: number;
  voyageurId: string;
  hebergementId: number;
  scoreGlobal: number;
}

export interface RecommandationResponse extends RecommandationRequest {
  idRecommendation: number;
  dateGeneration: string;
}

export interface ExplicationResponse {
  idRecommendation: number;
  explication: string;
}
