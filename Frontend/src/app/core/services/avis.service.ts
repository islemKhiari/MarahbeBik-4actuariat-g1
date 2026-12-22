import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AvisDetailResponseDTO,
  AvisRequestDTO,
  AvisResponseDTO,
  AvisUpdateDTO,
  SignalementRequestDTO,
  SignalementResponseDTO,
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

  listerAvisParVoyageur(voyageurId: string): Observable<AvisResponseDTO[]> {
    return this.http.get<AvisResponseDTO[]>(
      `${this.baseUrl}/avis/voyageur/${encodeURIComponent(voyageurId)}`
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

  creerAvis(payload: AvisRequestDTO): Observable<AvisResponseDTO> {
    return this.http.post<AvisResponseDTO>(`${this.baseUrl}/avis`, payload);
  }

  modifierAvis(id: number, payload: AvisUpdateDTO): Observable<AvisResponseDTO> {
    return this.http.put<AvisResponseDTO>(`${this.baseUrl}/avis/${id}`, payload);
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
}
