import { Component, Input } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft, faArrowRight, faCalendarDays, faChevronLeft, faChevronRight, faCircleCheck, faClock,
  faCompass, faLandmark, faLocationDot, faPersonSwimming, faSpa, faTableCellsLarge,
  faUsers, faUtensils, faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';

const icones = {
  apps: faTableCellsLarge, restaurant: faUtensils, spa: faSpa, surfing: faPersonSwimming,
  museum: faLandmark, celebration: faWandMagicSparkles, explore: faCompass,
  calendar_month: faCalendarDays, event: faCalendarDays, groups: faUsers, location_on: faLocationDot,
  arrow_forward: faArrowRight, arrow_back: faArrowLeft, chevron_left: faChevronLeft,
  chevron_right: faChevronRight, schedule: faClock, check_circle: faCircleCheck,
};

@Component({
  selector: 'app-icone-prestation',
  standalone: true,
  imports: [FontAwesomeModule],
  template: '<fa-icon [icon]="icone" aria-hidden="true" />',
  styles: [':host {display:inline-flex;align-items:center;line-height:1}']
})
export class IconePrestationComponent {
  @Input({required: true}) nom = '';
  get icone() { return icones[this.nom as keyof typeof icones] ?? faCompass; }
}
