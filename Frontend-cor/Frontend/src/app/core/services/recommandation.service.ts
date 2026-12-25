import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PreferenceRequest,
  PreferenceResponse,
  RecommandationResponse,
} from '../../shared/models/recommandation.model';

@Injectable({
  providedIn: 'root',
})
export class RecommandationService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // ==================== PREFERENCES (MS5) ====================

  listerPreferences(): Observable<PreferenceResponse[]> {
    return this.http.get<PreferenceResponse[]>(`${this.baseUrl}/preferences`);
  }

  trouverPreference(id: number): Observable<PreferenceResponse> {
    return this.http.get<PreferenceResponse>(`${this.baseUrl}/preferences/${id}`);
  }

  creerPreference(payload: PreferenceRequest): Observable<PreferenceResponse> {
    return this.http.post<PreferenceResponse>(`${this.baseUrl}/preferences`, payload);
  }

  modifierPreference(
    id: number,
    payload: PreferenceRequest
  ): Observable<PreferenceResponse> {
    return this.http.put<PreferenceResponse>(
      `${this.baseUrl}/preferences/${id}`,
      payload
    );
  }

  supprimerPreference(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/preferences/${id}`);
  }

  // ==================== RECOMMANDATIONS (MS5) ====================

  listerRecommandations(): Observable<RecommandationResponse[]> {
    return this.http.get<RecommandationResponse[]>(`${this.baseUrl}/recommandations`);
  }

  trouverRecommandation(id: number): Observable<RecommandationResponse> {
    return this.http.get<RecommandationResponse>(
      `${this.baseUrl}/recommandations/${id}`
    );
  }

  supprimerRecommandation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/recommandations/${id}`);
  }
}
