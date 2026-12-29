import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, timer, exhaustMap, switchMap, take, timeout, filter, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChoixSejour, SejourCatalogue, DemandePrestation, OffreHote, FormulaireOffre,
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

  private assistance(route:string, donnees:object) {
    const base = this.baseUrl+'/prestations/assistance';
    return this.http.post<{id:string}>(base+'/'+route,donnees).pipe(
      switchMap(({id}) => timer(550,1000).pipe(
        exhaustMap(() => this.http.get<{etat:string;valeur:string}>(base+'/resultats/'+id)),
        filter(r => r.etat === 'termine'),
        take(1),
        map(r => r.valeur)
      )),
      timeout(40000)
    );
  }

  comprendre(question:string) {
    return this.assistance('recherche',{question});
  }

  prevenir(id:number,date:string) {
    return this.http.post<PrestationDTO>(`${this.baseUrl}/prestations/${id}/alerte-meteo`,{date});
  }

  suggerer(demande: { titre:string; description:string; categorie:string; mode:string; langue:string }) {
    return this.assistance('texte',demande);
  }

  publierPhoto(jpeg:string) {
    return this.assistance('photo',{jpeg});
  }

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

  optionsModification(id: number) {
    return this.http.get<ChoixSejour>(`${this.baseUrl}/reservations-prestations/${id}/options-modification`);
  }

  annulerReservation(id: number, revision?: number): Observable<ReservationPrestationDTO> {
    return this.http.patch<ReservationPrestationDTO>(
      `${this.baseUrl}/reservations-prestations/${id}/annuler`,
      {},
      { params: revision == null ? {} : { revision } }
    );
  }

  sejoursCatalogue() {
    return this.http.get<SejourCatalogue[]>(`${this.baseUrl}/reservations-prestations/mes-sejours`);
  }

  sejours(prestationId: number) {
    return this.http.get<ChoixSejour[]>(`${this.baseUrl}/reservations-prestations/sejours-disponibles/${prestationId}`);
  }

  disponibles(sejourId: number, places?:number) {
    return this.http.get<PrestationDTO[]>(`${this.baseUrl}/reservations-prestations/disponibles/${sejourId}`,
      {params:places ? {places} : {}});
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

  billet(id:number) {
    return this.http.post<{code:string; png:string; texte:string; document:string}>(`${this.baseUrl}/reservations-prestations/${id}/billet`, {});
  }

  supervision() {
    return this.http.get<PrestationDTO[]>(`${this.baseUrl}/prestations/supervision`);
  }

  moderer(id: number, suspendre: boolean, motif: string) {
    return this.http.patch<PrestationDTO>(`${this.baseUrl}/prestations/${id}/moderation`, { suspendre, motif });
  }

  listerToutesReservationsPrestations(): Observable<ReservationPrestationDTO[]> {
    return this.http.get<ReservationPrestationDTO[]>(`${this.baseUrl}/reservations-prestations`);
  }

  supprimerReservationPrestation(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/reservations-prestations/${id}`);
  }
}
