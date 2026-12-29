import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import * as L from 'leaflet';
import { environment } from '../../../../environments/environment';

interface Localisation {
  maisonId: number;
  ville: string;
  latitude: number;
  longitude: number;
}

/** Carte de la ville d'une maison (position : MS1, carte : Leaflet + OpenStreetMap). */
@Component({
  selector: 'app-carte-maison',
  standalone: true,
  imports: [CommonModule],
  // Leaflet crée ses propres éléments HTML : ses styles doivent être globaux
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../../../../node_modules/leaflet/dist/leaflet.css'],
  template: `
    <section class="carte-maison">
      <h2>Où se situe la maison</h2>
      <p *ngIf="erreur">La carte est momentanément indisponible.</p>
      <div #carte class="carte-maison__carte" [hidden]="erreur"></div>
      <small *ngIf="!erreur">Position approximative : centre de la ville.</small>
    </section>
  `,
  styles: [
    `
      .carte-maison { padding: 28px 0; border-bottom: 1px solid var(--mb-border); }
      .carte-maison h2 {
        font-family: var(--mb-font-display);
        font-size: 23px;
        color: var(--mb-primary-dark);
        margin-bottom: 14px;
      }
      /* isolation : la carte ne passe pas au-dessus du menu ou des fenêtres du site */
      .carte-maison__carte { height: 340px; border-radius: 14px; isolation: isolate; }
      .carte-maison p, .carte-maison small { color: var(--mb-text-muted); }
      .carte-maison small { display: block; margin-top: 8px; }
    `,
  ],
})
export class CarteMaisonComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) maisonId!: number;
  @ViewChild('carte') private conteneur!: ElementRef<HTMLDivElement>;

  private http = inject(HttpClient);
  private requete?: Subscription;
  private carte?: L.Map;
  private zone?: L.Circle;

  erreur = false;

  ngAfterViewInit(): void {
    this.charger();
  }

  ngOnChanges(): void {
    // Au premier passage, la page n'est pas encore prête : ngAfterViewInit s'en charge
    if (this.conteneur) this.charger();
  }

  ngOnDestroy(): void {
    this.requete?.unsubscribe();
    this.carte?.remove();
  }

  private charger(): void {
    this.requete?.unsubscribe();
    this.requete = this.http
      .get<Localisation>(`${environment.apiUrl}/maisons/${this.maisonId}/localisation`)
      .subscribe({
        next: (lieu) => {
          this.erreur = false;
          this.afficher(lieu);
        },
        error: () => (this.erreur = true),
      });
  }

  private afficher(lieu: Localisation): void {
    const position: L.LatLngTuple = [lieu.latitude, lieu.longitude];

    if (!this.carte) {
      this.carte = L.map(this.conteneur.nativeElement, { scrollWheelZoom: false });
      // La mention OpenStreetMap est obligatoire : ne pas la supprimer
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        referrerPolicy: 'strict-origin-when-cross-origin',
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(this.carte);
    }

    this.carte.setView(position, 13);
    this.zone?.remove();
    this.zone = L.circle(position, { radius: 900, color: '#1d6fa5', fillOpacity: 0.2 }).addTo(this.carte);

    // textContent : le nom de la ville est affiché comme du texte, jamais comme du HTML
    const texte = document.createElement('strong');
    texte.textContent = lieu.ville;
    this.zone.bindPopup(texte);

    // La taille du cadre peut changer après l'affichage de la page
    setTimeout(() => this.carte?.invalidateSize());
  }
}
