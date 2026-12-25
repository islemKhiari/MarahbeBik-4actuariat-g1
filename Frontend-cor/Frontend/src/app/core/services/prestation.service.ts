import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChoixSejour, DemandePrestation, OffreHote, FormulaireOffre,
  PrestationDTO,
  PrestationDetailResponse,
  ReservationPrestationDTO,
  ReservationPrestationDetailResponse,
} from '../../shared/models/prestation.model';


@Injectable({
  providedIn: 'root',
})
export class PrestationService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // ==================== PRESTATIONS ====================

  listerPrestations(): Observable<PrestationDTO[]> {
    return this.http.get<PrestationDTO[]>(`${this.baseUrl}/prestations`);
  }

  trouverPrestation(id: number): Observable<PrestationDTO> {
    return this.http.get<PrestationDTO>(`${this.baseUrl}/prestations/${id}`);
  }

  trouverDetailPrestation(id: number): Observable<PrestationDetailResponse> {
    return this.http.get<PrestationDetailResponse>(
      `${this.baseUrl}/prestations/${id}/detail`
    );
  }

  listerParHebergement(hebergementId: number): Observable<PrestationDTO[]> {
    return this.http.get<PrestationDTO[]>(
      `${this.baseUrl}/prestations/par-hebergement/${hebergementId}`
    );
  }

  // ==================== RESERVATIONS PRESTATIONS ====================

  reserverPrestation(
    payload: DemandePrestation
  ): Observable<ReservationPrestationDTO> {
    return this.http.post<ReservationPrestationDTO>(
      `${this.baseUrl}/reservations-prestations`,
      payload
    );
  }

  listerReservationsParVoyageur(
    voyageurId: string
  ): Observable<ReservationPrestationDTO[]> {
    return this.http.get<ReservationPrestationDTO[]>(
      `${this.baseUrl}/reservations-prestations/par-voyageur/${encodeURIComponent(voyageurId)}`
    );
  }

  listerReservationsParSejour(
    sejourId: number
  ): Observable<ReservationPrestationDTO[]> {
    return this.http.get<ReservationPrestationDTO[]>(
      `${this.baseUrl}/reservations-prestations/par-sejour/${sejourId}`
    );
  }

  trouverDetailReservation(
    id: number
  ): Observable<ReservationPrestationDetailResponse> {
    return this.http.get<ReservationPrestationDetailResponse>(
      `${this.baseUrl}/reservations-prestations/${id}/detail`
    );
  }

  modifierReservation(
    id: number,
    payload: DemandePrestation
  ): Observable<ReservationPrestationDTO> {
    return this.http.put<ReservationPrestationDTO>(
      `${this.baseUrl}/reservations-prestations/${id}`,
      payload
    );
  }

  annulerReservation(id: number): Observable<ReservationPrestationDTO> {
    return this.http.patch<ReservationPrestationDTO>(
      `${this.baseUrl}/reservations-prestations/${id}/annuler`,
      {}
    );
  }

  sejours(prestationId: number) {
    return this.http.get<ChoixSejour[]>(`${this.baseUrl}/reservations-prestations/sejours-disponibles/${prestationId}`);
  }

  disponibles(sejourId: number) {
    return this.http.get<PrestationDTO[]>(`${this.baseUrl}/reservations-prestations/disponibles/${sejourId}`);
  }

  devis(payload: DemandePrestation) {
    return this.http.post<ReservationPrestationDTO>(`${this.baseUrl}/reservations-prestations/devis`, payload);
  }

  mesReservations() {
    return this.http.get<ReservationPrestationDTO[]>(`${this.baseUrl}/reservations-prestations/mes-reservations`);
  }

  tableauHote(maisonId: number) {
    return this.http.get<OffreHote[]>(`${this.baseUrl}/prestations/hote/${maisonId}`);
  }

  enregistrer(offre: FormulaireOffre, id?: number) {
    return id ? this.http.put<PrestationDTO>(`${this.baseUrl}/prestations/${id}`, offre)
              : this.http.post<PrestationDTO>(`${this.baseUrl}/prestations`, offre);
  }

  activer(id: number, active: boolean) {
    return this.http.patch<PrestationDTO>(`${this.baseUrl}/prestations/${id}/activation`, {}, { params: { active } });
  }

  supprimer(id: number) {
    return this.http.delete<void>(`${this.baseUrl}/prestations/${id}`);
  }

  listerToutesReservationsPrestations(): Observable<ReservationPrestationDTO[]> {
    return this.http.get<ReservationPrestationDTO[]>(`${this.baseUrl}/reservations-prestations`);
  }

  supprimerReservationPrestation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/reservations-prestations/${id}`);
  }
}
