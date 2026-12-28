import { Component, Input, OnChanges } from '@angular/core';
import { getCategorieMeta } from '../../models/prestation.model';
import { IconePrestationComponent } from './icone-prestation.component';
import { photoValide } from '../../utilities/prestations';

@Component({
  selector: 'app-photo-prestation',
  standalone: true,
  imports: [IconePrestationComponent],
  template: `
    @if (image) {
      <img [src]="image" [alt]="illustration ? '' : titre" referrerpolicy="no-referrer"
        [loading]="prioritaire ? 'eager' : 'lazy'" (error)="repli()" />
      @if (illustration) { <small>Illustration</small> }
    } @else {
      <div class="motif" aria-hidden="true"><app-icone-prestation [nom]="categorie ? meta.icon : 'calendar_month'" /></div>
    }
  `,
  styles: [`
    :host { display:block; width:100%; height:100%; position:relative; overflow:hidden; background:var(--mb-primary-light); }
    img { width:100%; height:100%; object-fit:cover; display:block; }
    small { position:absolute; left:12px; bottom:10px; color:white; padding:3px 8px; background:#102f44b8; border-radius:6px; font-size:11px; }
    .motif { display:grid; place-items:center; height:100%; background:radial-gradient(circle at 80% 30%, #ffb47d 0 8%, transparent 8.4%), radial-gradient(ellipse at 0 140%, #147692 0 46%, transparent 46.5%), radial-gradient(ellipse at 100% 130%, #57bcbf 0 53%, transparent 53.5%), #d8eff3; }
    .motif app-icone-prestation { color:var(--mb-primary-dark); font-size:44px; }
  `]
})
export class PhotoPrestationComponent implements OnChanges {
  @Input() url?: string | null;
  @Input() titre = '';
  @Input() categorie = '';
  @Input() prioritaire = false;
  image = '';
  illustration = false;
  get meta() { return getCategorieMeta(this.categorie); }
  ngOnChanges() {
    this.image = this.url && photoValide(this.url) ? this.url : '';
    this.illustration = false;
    if (!this.image) this.repli();
  }
  repli() {
    this.image = !this.illustration && this.categorie ? this.meta.image : '';
    this.illustration = true;
  }
}
