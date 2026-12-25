import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { FooterComponent } from '../../shared/components/footer/footer.component';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  template: `
    <div class="public-shell" data-theme="public">
      <app-header></app-header>
      <main class="public-shell__content">
        <router-outlet></router-outlet>
      </main>
      <app-footer></app-footer>
    </div>
  `,
  styles: [
    `
      .public-shell {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
      }
      .public-shell__content {
        flex: 1;
      }
    `,
  ],
})
export class PublicLayoutComponent {}
