import { Injectable, signal, computed } from '@angular/core';
import Keycloak, { KeycloakProfile, KeycloakTokenParsed } from 'keycloak-js';
import { environment } from '../../../environments/environment';

export type AppRole = 'VOYAGEUR' | 'HOTE' | 'ADMIN';

export interface UserProfile {
  username: string;
  fullName: string;
  firstName: string;
  lastName: string;
  email: string;
  roles: AppRole[];
  rawRoles: string[];
  subject: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private keycloak: Keycloak;
  private initialized = false;

  readonly isAuthenticated = signal<boolean>(false);
  readonly isKeycloakReachable = signal<boolean>(true);
  readonly profile = signal<UserProfile | null>(null);
  readonly tokenParsed = signal<KeycloakTokenParsed | null>(null);

  readonly isVoyageur = computed(() => this.profile()?.roles.includes('VOYAGEUR') ?? false);
  readonly isHote = computed(() => this.profile()?.roles.includes('HOTE') ?? false);
  readonly isAdmin = computed(() => this.profile()?.roles.includes('ADMIN') ?? false);
  readonly isHoteOrAdminOnly = computed(
    () => (this.isHote() || this.isAdmin()) && !this.isVoyageur()
  );

  constructor() {
    this.keycloak = new Keycloak({
      url: environment.keycloak.url,
      realm: environment.keycloak.realm,
      clientId: environment.keycloak.clientId,
    });
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    try {
      const authenticated = await this.keycloak.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        checkLoginIframe: false,
        silentCheckSsoFallback: false,
      });

      this.isKeycloakReachable.set(true);
      this.syncState(authenticated);

      this.keycloak.onAuthSuccess = () => this.syncState(true);
      this.keycloak.onAuthRefreshSuccess = () => this.syncState(true);
      this.keycloak.onAuthLogout = () => this.syncState(false);
      this.keycloak.onTokenExpired = () => {
        this.keycloak.updateToken(30).catch(() => this.syncState(false));
      };
    } catch (err) {
      // Ne bloque pas l'affichage public si Keycloak n'est pas encore démarré ou clientId non créé
      console.warn('[MarahbeBik Auth] Initialisation Keycloak impossible :', err);
      this.isKeycloakReachable.set(false);
      this.syncState(false);
    }
  }

  private syncState(authenticated: boolean): void {
    this.isAuthenticated.set(authenticated);
    if (!authenticated || !this.keycloak.tokenParsed) {
      this.profile.set(null);
      this.tokenParsed.set(null);
      return;
    }

    const parsed = this.keycloak.tokenParsed as KeycloakTokenParsed & Record<string, any>;
    this.tokenParsed.set(parsed);

    const rawRoles: string[] = Array.isArray(parsed['realm_access']?.roles)
      ? parsed['realm_access'].roles
      : [];

    const appRoles: AppRole[] = (['VOYAGEUR', 'HOTE', 'ADMIN'] as AppRole[]).filter((r) =>
      rawRoles.some((rr) => rr.toUpperCase() === r)
    );

    const username = parsed['preferred_username'] || parsed.sub || '';
    const firstName = parsed['given_name'] || '';
    const lastName = parsed['family_name'] || '';
    const display = parsed['name'] || `${firstName} ${lastName}`.trim() || parsed['preferred_username'];
    const fullName = display && !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(display)
      ? display : 'Mon compte';

    this.profile.set({
      username,
      fullName,
      firstName,
      lastName,
      email: parsed['email'] || '',
      roles: appRoles,
      rawRoles,
      subject: parsed.sub || '',
    });
  }

  async login(redirectPath?: string): Promise<void> {
    if (!redirectPath || redirectPath === '/') {
      sessionStorage.setItem('mb_post_login_redirect', '1');
    } else {
      sessionStorage.removeItem('mb_post_login_redirect');
    }
    const redirectUri = redirectPath
      ? `${window.location.origin}${redirectPath.startsWith('/') ? redirectPath : '/' + redirectPath}`
      : window.location.href;
    await this.keycloak.login({ redirectUri });
  }

  consumePostLoginRedirect(): boolean {
    const flag = sessionStorage.getItem('mb_post_login_redirect');
    if (flag) {
      sessionStorage.removeItem('mb_post_login_redirect');
      return true;
    }
    return false;
  }

  getPreferredHomeRoute(): string {
    const roles = this.profile()?.roles ?? [];
    if (roles.includes('ADMIN')) return '/admin/dashboard';
    if (roles.includes('HOTE')) return '/proprietaire/dashboard';
    return '/';
  }

  async register(redirectPath?: string): Promise<void> {
    const redirectUri = redirectPath
      ? `${window.location.origin}${redirectPath.startsWith('/') ? redirectPath : '/' + redirectPath}`
      : window.location.href;
    await this.keycloak.register({ redirectUri });
  }

  async logout(): Promise<void> {
    this.syncState(false);
    await this.keycloak.logout({ redirectUri: window.location.origin });
  }

  async getValidToken(): Promise<string | null> {
    if (!this.isAuthenticated()) return null;
    try {
      await this.keycloak.updateToken(30);
      return this.keycloak.token ?? null;
    } catch {
      this.syncState(false);
      return null;
    }
  }

  getToken(): string | null {
    return this.isAuthenticated() ? (this.keycloak.token ?? null) : null;
  }

  getUsername(): string {
    return this.profile()?.username ?? '';
  }

  hasRole(role: AppRole): boolean {
    return this.profile()?.roles.includes(role) ?? false;
  }

  hasAnyRole(roles: AppRole[]): boolean {
    const userRoles = this.profile()?.roles ?? [];
    return roles.some((r) => userRoles.includes(r));
  }

  async loadAccountProfile(): Promise<KeycloakProfile | null> {
    if (!this.isAuthenticated()) return null;
    try {
      return await this.keycloak.loadUserProfile();
    } catch {
      return null;
    }
  }
}
