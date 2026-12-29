import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BlocResponse,
  ChangementStatutRequest,
  DisponibiliteResponse,
  JourCalendrierResponse,
  PolitiqueAnnulationResponse,
  ReservationRequest,
  ReservationResponse,
  StatutReservation,
} from '../../shared/models/reservation.model';

@Injectable({
  providedIn: 'root',
})
export class ReservationService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  listerReservations(statut?: StatutReservation, hoteId?: string): Observable<ReservationResponse[]> {
    let params = new HttpParams();
    if (statut) {
      params = params.set('statut', statut);
    }
    if (hoteId) {
      params = params.set('hoteId', hoteId);
    }
    return this.http.get<ReservationResponse[]>(`${this.baseUrl}/reservations`, { params });
  }

  trouverReservation(id: number): Observable<ReservationResponse> {
    return this.http.get<ReservationResponse>(`${this.baseUrl}/reservations/${id}`);
  }

  creerReservation(payload: ReservationRequest): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(`${this.baseUrl}/reservations`, payload);
  }

  annulerReservation(
    id: number,
    payload: ChangementStatutRequest
  ): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(
      `${this.baseUrl}/reservations/${id}/annuler`,
      payload
    );
  }

  terminerReservation(
    id: number,
    payload: ChangementStatutRequest
  ): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(
      `${this.baseUrl}/reservations/${id}/terminer`,
      payload
    );
  }

  listerBlocsParChambre(chambreId: number): Observable<BlocResponse[]> {
    const params = new HttpParams().set('chambreId', chambreId.toString());
    return this.http.get<BlocResponse[]>(`${this.baseUrl}/blocs`, { params });
  }

  verifierDisponibilite(
    chambreId: number,
    dateArrivee: string,
    dateDepart: string
  ): Observable<DisponibiliteResponse> {
    const params = new HttpParams()
      .set('chambreId', chambreId.toString())
      .set('dateArrivee', dateArrivee)
      .set('dateDepart', dateDepart);
    return this.http.get<DisponibiliteResponse>(`${this.baseUrl}/blocs/disponibilite`, {
      params,
    });
  }

  calendrierChambre(
    chambreId: number,
    debut: string,
    fin: string
  ): Observable<JourCalendrierResponse[]> {
    const params = new HttpParams()
      .set('chambreId', chambreId.toString())
      .set('debut', debut)
      .set('fin', fin);
    return this.http.get<JourCalendrierResponse[]>(`${this.baseUrl}/blocs/calendrier`, {
      params,
    });
  }

  listerPolitiquesAnnulation(): Observable<PolitiqueAnnulationResponse[]> {
    return this.http.get<PolitiqueAnnulationResponse[]>(
      `${this.baseUrl}/politiques-annulation`
    );
  }
}
