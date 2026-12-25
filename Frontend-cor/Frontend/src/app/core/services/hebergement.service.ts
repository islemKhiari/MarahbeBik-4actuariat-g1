import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChambreRequest,
  ChambreResponse,
  EquipementResponse,
  MaisonRequest,
  MaisonResponse,
  MaisonSearchFilter,
} from '../../shared/models/hebergement.model';

@Injectable({
  providedIn: 'root',
})
export class HebergementService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  listerMaisons(filter?: MaisonSearchFilter): Observable<MaisonResponse[]> {
    let params = new HttpParams();
    if (filter?.ville?.trim()) {
      params = params.set('ville', filter.ville.trim());
    }
    if (filter?.capacite && filter.capacite > 0) {
      params = params.set('capacite', filter.capacite.toString());
    }
    if (filter?.budgetMax && filter.budgetMax > 0) {
      params = params.set('budgetMax', filter.budgetMax.toString());
    }
    return this.http.get<MaisonResponse[]>(`${this.baseUrl}/maisons`, { params });
  }

  parProprietaire(nom: string) {
    return this.http.get<MaisonResponse[]>(`${this.baseUrl}/maisons/proprietaire/${encodeURIComponent(nom)}`);
  }

  trouverMaison(id: number): Observable<MaisonResponse> {
    return this.http.get<MaisonResponse>(`${this.baseUrl}/maisons/${id}`);
  }

  creerMaison(payload: MaisonRequest): Observable<MaisonResponse> {
    return this.http.post<MaisonResponse>(`${this.baseUrl}/maisons`, payload);
  }

  modifierMaison(id: number, payload: MaisonRequest): Observable<MaisonResponse> {
    return this.http.put<MaisonResponse>(`${this.baseUrl}/maisons/${id}`, payload);
  }

  supprimerMaison(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/maisons/${id}`);
  }

  listerChambresParMaison(maisonId: number): Observable<ChambreResponse[]> {
    return this.http.get<ChambreResponse[]>(`${this.baseUrl}/maisons/${maisonId}/chambres`);
  }

  creerChambre(maisonId: number, payload: ChambreRequest): Observable<ChambreResponse> {
    return this.http.post<ChambreResponse>(
      `${this.baseUrl}/maisons/${maisonId}/chambres`,
      payload
    );
  }

  modifierChambre(id: number, payload: ChambreRequest): Observable<ChambreResponse> {
    return this.http.put<ChambreResponse>(`${this.baseUrl}/chambres/${id}`, payload);
  }

  supprimerChambre(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/chambres/${id}`);
  }

  trouverChambre(id: number): Observable<ChambreResponse> {
    return this.http.get<ChambreResponse>(`${this.baseUrl}/chambres/${id}`);
  }

  listerEquipements(): Observable<EquipementResponse[]> {
    return this.http.get<EquipementResponse[]>(`${this.baseUrl}/equipements`);
  }

  getPrixMinimum(maison: MaisonResponse): number | null {
    if (!maison.chambres?.length) return null;
    return Math.min(...maison.chambres.map((c) => Number(c.prixParNuit)));
  }

  getCapaciteMaximale(maison: MaisonResponse): number {
    if (!maison.chambres?.length) return 0;
    return Math.max(...maison.chambres.map((c) => Number(c.capacite)));
  }
}
