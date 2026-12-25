import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PrestationService } from '../../../core/services/prestation.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ReservationPrestationDTO, ReservationPrestationDetailResponse } from '../../../shared/models/prestation.model';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { messagePrestation, montant } from '../../../shared/utilities/prestations';

@Component({
  selector: 'app-mes-prestations',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './mes-prestations.component.html',
  styleUrls: ['../../../shared/prestations.scss'],
  styles: [`
    .panel { overflow-wrap: anywhere; }
    .modif { max-width: 430px; }
    .ligne strong { font-size: 18px; color: var(--mb-primary-dark); }
    .annulation { border-left: 4px solid var(--mb-danger); padding-left: 16px; }
  `]
})
export class MesPrestationsComponent implements OnInit {
  private api = inject(PrestationService);
  private notification = inject(NotificationService);
  readonly prix = montant;
  readonly onglets = ['Toutes', 'À venir', 'Terminées', 'Annulées'];
  onglet = 'Toutes';
  lignes: ReservationPrestationDTO[] = [];
  details: Record<number, ReservationPrestationDetailResponse> = {};
  ouverte?: number;
  action: 'modifier' | 'annuler' | 'detail' | null = null;
  places = 1;
  participants: string[] = [];

  basculer(nom: string) {
    this.participants = this.participants.includes(nom)
      ? this.participants.filter(p => p !== nom) : [...this.participants, nom];
  }
  envoi = false;
  chargement = true;
  erreur = '';
  erreurAction = '';
  detailEnCours?: number;

  ngOnInit() { this.charger(); }

  groupe(r: ReservationPrestationDTO) {
    return r.statut === 'ANNULEE' ? 'Annulées' : r.terminee ? 'Terminées' : 'À venir';
  }

  get visibles() {
    return this.lignes.filter(r => this.onglet === 'Toutes' || this.onglet === this.groupe(r));
  }

  charger() {
    this.chargement = true;
    this.erreur = '';
    this.action = null;
    this.details = {};
    this.api.mesReservations().subscribe({
      next: lignes => {
        this.lignes = lignes.sort((a,b) => (b.dateReservation || '').localeCompare(a.dateReservation || ''));
        this.chargement = false;
      },
      error: e => {
        this.chargement = false;
        this.erreur = messagePrestation(e);
      },
    });
  }

  ouvrir(r: ReservationPrestationDTO, action: 'modifier' | 'annuler' | 'detail') {
    this.ouverte = r.id;
    this.action = action;
    this.places = r.nombrePlaces;
    this.participants = [...r.participants];
    this.erreurAction = '';
    if (action !== 'detail' || this.details[r.id]) return;
    this.detailEnCours = r.id;
    this.api.trouverDetailReservation(r.id).subscribe({
      next: detail => {
        this.details[r.id] = detail;
        if (this.detailEnCours === r.id) this.detailEnCours = undefined;
      },
      error: e => {
        if (this.detailEnCours !== r.id) return;
        this.detailEnCours = undefined;
        if (this.action === 'detail' && this.ouverte === r.id) this.erreurAction = messagePrestation(e);
      },
    });
  }

  valide(r: ReservationPrestationDTO) {
    return Number.isInteger(this.places) && this.places >= 1 && this.participants.length <= this.places && this.places <= r.maximumPlaces;
  }

  confirmer(r: ReservationPrestationDTO) {
    const annuler = this.action === 'annuler';
    if (this.envoi || (annuler ? !r.annulable : !r.modifiable || !this.valide(r))) return;
    this.envoi = true;
    this.erreurAction = '';
    const requete = annuler ? this.api.annulerReservation(r.id) : this.api.modifierReservation(r.id, {
      prestationId: r.prestationId, reservationSejourId: r.reservationSejourId,
      nombrePlaces: this.places, creneau: r.creneau, participants: this.participants, prixUnitaire: r.tarifModification
    });
    requete.subscribe({
      next: resultat => {
        this.lignes = this.lignes.map(l => l.id === r.id ? resultat : l);
        delete this.details[r.id];
        this.envoi = false;
        this.action = null;
        this.notification.success(annuler ? 'Votre réservation a été annulée.' : 'Nombre de participants mis à jour.');
      },
      error: e => {
        this.envoi = false;
        this.erreurAction = messagePrestation(e);
      },
    });
  }
}
