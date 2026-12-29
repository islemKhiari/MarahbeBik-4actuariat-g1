import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AvisDetailResponseDTO,
  AvisRequestDTO,
  AvisResponseDTO,
  AvisStatistiquesDTO,
  AvisTendanceDTO,
  AvisUpdateDTO,
  PeriodeTendanceAvis,
  ReponseRequestDTO,
  ReservationEligibleDTO,
  SignalementRequestDTO,
  SignalementResponseDTO,
  StatutAvis,
  StatutSignalement,
} from '../../shared/models/avis.model';

@Injectable({
  providedIn: 'root',
})
export class AvisService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  listerAvisPubliesParMaison(maisonId: number): Observable<AvisResponseDTO[]> {
    return this.http.get<AvisResponseDTO[]>(`${this.baseUrl}/avis/maison/${maisonId}`);
  }

  getMoyenneMaison(maisonId: number): Observable<number> {
    return this.http.get<number>(`${this.baseUrl}/avis/maison/${maisonId}/moyenne`);
  }

  getStatistiques(maisonId: number): Observable<AvisStatistiquesDTO> {
    const params = new HttpParams().set('produitId', maisonId);
    return this.http.get<AvisStatistiquesDTO>(`${this.baseUrl}/avis/statistiques`, { params });
  }

  getTendances(
    periode: PeriodeTendanceAvis,
    maisonId?: number
  ): Observable<AvisTendanceDTO[]> {
    let params = new HttpParams().set('periode', periode);
    if (maisonId !== undefined) params = params.set('produitId', maisonId);
    return this.http.get<AvisTendanceDTO[]>(`${this.baseUrl}/avis/tendances`, { params });
  }

  listerAvisParVoyageur(voyageurId: string): Observable<AvisResponseDTO[]> {
    return this.http.get<AvisResponseDTO[]>(
      `${this.baseUrl}/avis/voyageur/${encodeURIComponent(voyageurId)}`
    );
  }

  listerTousLesAvis(): Observable<AvisResponseDTO[]> {
    return this.http.get<AvisResponseDTO[]>(`${this.baseUrl}/avis`);
  }

  listerAvisParProprietaire(proprietaireId: string): Observable<AvisResponseDTO[]> {
    return this.http.get<AvisResponseDTO[]>(
      `${this.baseUrl}/avis/proprietaire/${encodeURIComponent(proprietaireId)}`
    );
  }

  trouverDetailAvis(id: number): Observable<AvisDetailResponseDTO> {
    return this.http.get<AvisDetailResponseDTO>(`${this.baseUrl}/avis/${id}/details`);
  }

  verifierEligibiliteReservation(reservationId: number): Observable<boolean> {
    return this.http.get<boolean>(
      `${this.baseUrl}/avis/reservations-eligibles/${reservationId}/check`
    );
  }

  listerReservationsEligibles(): Observable<ReservationEligibleDTO[]> {
    return this.http.get<ReservationEligibleDTO[]>(
      `${this.baseUrl}/avis/reservations-eligibles`
    );
  }

  creerAvis(payload: AvisRequestDTO): Observable<AvisResponseDTO> {
    return this.http.post<AvisResponseDTO>(`${this.baseUrl}/avis`, payload);
  }

  modifierAvis(id: number, payload: AvisUpdateDTO): Observable<AvisResponseDTO> {
    return this.http.put<AvisResponseDTO>(`${this.baseUrl}/avis/${id}`, payload);
  }

  changerStatutAvis(id: number, statut: StatutAvis): Observable<AvisResponseDTO> {
    const params = new HttpParams().set('statut', statut);
    return this.http.patch<AvisResponseDTO>(`${this.baseUrl}/avis/${id}/statut`, {}, { params });
  }

  repondreAvis(id: number, payload: ReponseRequestDTO): Observable<AvisResponseDTO> {
    return this.http.put<AvisResponseDTO>(`${this.baseUrl}/avis/${id}/reponse`, payload);
  }

  supprimerAvis(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/avis/${id}`);
  }

  signalerAvis(
    avisId: number,
    payload: SignalementRequestDTO
  ): Observable<SignalementResponseDTO> {
    return this.http.post<SignalementResponseDTO>(
      `${this.baseUrl}/avis/signalements/avis/${avisId}`,
      payload
    );
  }

  listerSignalements(): Observable<SignalementResponseDTO[]> {
    return this.http.get<SignalementResponseDTO[]>(`${this.baseUrl}/avis/signalements`);
  }

  listerSignalementsParStatut(statut: StatutSignalement): Observable<SignalementResponseDTO[]> {
    const params = new HttpParams().set('statut', statut);
    return this.http.get<SignalementResponseDTO[]>(
      `${this.baseUrl}/avis/signalements/statut`,
      { params }
    );
  }

  listerSignalementsParAvis(avisId: number): Observable<SignalementResponseDTO[]> {
    return this.http.get<SignalementResponseDTO[]>(
      `${this.baseUrl}/avis/signalements/avis/${avisId}`
    );
  }

  traiterSignalement(
    signalementId: number,
    statut: StatutSignalement
  ): Observable<SignalementResponseDTO> {
    const params = new HttpParams().set('statut', statut);
    return this.http.patch<SignalementResponseDTO>(
      `${this.baseUrl}/avis/signalements/${signalementId}/traiter`,
      {},
      { params }
    );
  }

  supprimerSignalement(signalementId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/avis/signalements/${signalementId}`);
  }
}
