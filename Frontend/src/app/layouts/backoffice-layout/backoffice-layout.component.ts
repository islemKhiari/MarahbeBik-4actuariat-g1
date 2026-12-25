import { Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import {
  SidebarBrandComponent,
  SidebarComponent,
  SidebarHeaderComponent,
  SidebarNavComponent,
  SidebarNavHelper,
} from '@coreui/angular';
import { IconDirective, IconSetService } from '@coreui/icons-angular';
import {
  cilAccountLogout,
  cilArrowLeft,
  cilBan,
  cilCalendar,
  cilChart,
  cilCheckCircle,
  cilCommentBubble,
  cilCompass,
  cilEnvelopeOpen,
  cilHome,
  cilLayers,
  cilLightbulb,
  cilMenu,
  cilPencil,
  cilPeople,
  cilPlus,
  cilReload,
  cilSearch,
  cilSettings,
  cilSpeedometer,
  cilStar,
  cilTrash,
  cilWarning,
  cilXCircle,
} from '@coreui/icons';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_BADGE_CLASS, ROLE_LABELS } from '../../core/config/backoffice.config';
import { getNavItemsForScope } from './_nav';

@Component({
  selector: 'app-backoffice-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    SidebarComponent,
    SidebarHeaderComponent,
    SidebarBrandComponent,
    SidebarNavComponent,
    IconDirective,
  ],
  providers: [IconSetService, SidebarNavHelper],
  templateUrl: './backoffice-layout.component.html',
  styleUrls: [
    '../../../assets/styles/_backoffice-sidebar.scss',
    '../../../assets/styles/_backoffice-modal.scss',
    '../../../assets/styles/_backoffice-theme.scss',
  ],
  encapsulation: ViewEncapsulation.None,
})
export class BackofficeLayoutComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly iconSet = inject(IconSetService);

  readonly sidebarVisible = signal(true);
  readonly sidebarUnfoldable = signal(false);
  readonly currentTitle = signal('Tableau de bord');
  readonly scope: 'admin' | 'proprietaire';

  readonly navItems = computed(() =>
    getNavItemsForScope(this.scope, this.auth.profile()?.roles ?? [])
  );

  readonly activeRoleLabel = computed(() =>
    this.scope === 'admin' ? ROLE_LABELS.ADMIN : ROLE_LABELS.HOTE
  );

  readonly activeRoleClass = computed(() =>
    this.scope === 'admin' ? ROLE_BADGE_CLASS.ADMIN : ROLE_BADGE_CLASS.HOTE
  );

  readonly dataTheme = computed(() => (this.scope === 'admin' ? 'admin' : 'hote'));
  readonly year = new Date().getFullYear();

  constructor() {
    this.iconSet.icons = {
      cilSpeedometer,
      cilHome,
      cilCompass,
      cilCalendar,
      cilLightbulb,
      cilStar,
      cilCommentBubble,
      cilWarning,
      cilBan,
      cilReload,
      cilTrash,
      cilEnvelopeOpen,
      cilArrowLeft,
      cilAccountLogout,
      cilMenu,
      cilPlus,
      cilPencil,
      cilCheckCircle,
      cilXCircle,
      cilPeople,
      cilChart,
      cilSearch,
      cilLayers,
      cilSettings,
    };

    const dataScope = this.route.snapshot.data['scope'];
    this.scope = dataScope === 'admin' ? 'admin' : 'proprietaire';

    this.updateTitle();
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => this.updateTitle());
  }

  get initials(): string {
    const p = this.auth.profile();
    if (!p) return 'MB';
    if (p.firstName || p.lastName) {
      return `${p.firstName?.[0] || ''}${p.lastName?.[0] || ''}`.toUpperCase();
    }
    return (p.username?.[0] || 'M').toUpperCase();
  }

  toggleSidebar(): void {
    this.sidebarVisible.update((v) => !v);
  }

  toggleNarrow(): void {
    this.sidebarUnfoldable.update((v) => !v);
  }

  private updateTitle(): void {
    let child = this.route.firstChild;
    while (child?.firstChild) {
      child = child.firstChild;
    }
    const title = child?.snapshot?.data?.['title'];
    this.currentTitle.set(title ?? 'Tableau de bord');
  }
}

