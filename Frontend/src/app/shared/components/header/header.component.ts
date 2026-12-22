import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faBars,
  faSearch,
  faUserCircle,
  faGlobe,
  faSignOutAlt,
  faCalendarCheck,
  faCompass,
  faStar,
  faSlidersH,
  faUser,
  faHome,
} from '@fortawesome/free-solid-svg-icons';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RouterLinkActive,
    MatMenuModule,
    MatDividerModule,
    FontAwesomeModule,
    TranslateModule,
  ],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent {
  @Input() variant: 'default' | 'transparent' = 'default';
  @Input() showSearch = true;
  @Output() quickSearch = new EventEmitter<string>();

  readonly auth = inject(AuthService);
  private router = inject(Router);
  private translate = inject(TranslateService);

  searchTerm = '';
  currentLang = this.translate.currentLang || 'fr';

  faBars = faBars;
  faSearch = faSearch;
  faUserCircle = faUserCircle;
  faGlobe = faGlobe;
  faSignOutAlt = faSignOutAlt;
  faCalendarCheck = faCalendarCheck;
  faCompass = faCompass;
  faStar = faStar;
  faSlidersH = faSlidersH;
  faUser = faUser;
  faHome = faHome;

  onSubmitSearch(): void {
    const term = this.searchTerm.trim();
    if (this.quickSearch.observed) {
      this.quickSearch.emit(term);
    } else {
      this.router.navigate(['/hebergements'], {
        queryParams: term ? { ville: term } : {},
      });
    }
  }

  switchLang(lang: 'fr' | 'en' | 'ar'): void {
    this.currentLang = lang;
    this.translate.use(lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }

  login(): void {
    this.auth.login(this.router.url);
  }

  register(): void {
    this.auth.register(this.router.url);
  }

  logout(): void {
    this.auth.logout();
  }

  getInitials(): string {
    const profile = this.auth.profile();
    if (!profile) return '';
    if (profile.firstName || profile.lastName) {
      return `${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`.toUpperCase();
    }
    return (profile.username?.[0] || 'V').toUpperCase();
  }
}
