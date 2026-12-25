import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="about-page">
      <div class="hero">
        <span class="kicker">À propos de MarahbeBik</span>
        <h1>L’hospitalité tunisienne, authentique et connectée</h1>
        <p>
          MarahbeBik réunit des maisons d’hôtes de charme, des prestations touristiques
          locales et des recommandations intelligentes pour vivre la Tunisie autrement.
        </p>
      </div>

      <div class="pillars">
        <article class="mb-card pillar">
          <span class="material-symbols-outlined">villa</span>
          <h3>Maisons d’hôtes vérifiées</h3>
          <p>De Sidi Bou Saïd à Tozeur, découvrez des dars, menzels et villas adaptés à vos envies.</p>
        </article>
        <article class="mb-card pillar">
          <span class="material-symbols-outlined">explore</span>
          <h3>Prestations locales</h3>
          <p>Restauration traditionnelle, bien-être, sport, culture, loisirs et excursions directement associés à votre séjour.</p>
        </article>
        <article class="mb-card pillar">
          <span class="material-symbols-outlined">auto_awesome</span>
          <h3>Recommandations sur mesure</h3>
          <p>Définissez votre budget, votre destination et votre style pour obtenir des suggestions personnalisées.</p>
        </article>
      </div>

      <div class="cta-box">
        <h2>Prêt à explorer la Tunisie ?</h2>
        <div class="btns">
          <a routerLink="/hebergements" class="mb-btn-primary">Explorer les hébergements</a>
          <a routerLink="/prestations" class="mb-btn-outline">Découvrir les prestations</a>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .about-page {
        max-width: 1120px;
        margin: 0 auto;
        padding: 48px 24px;
      }
      .hero {
        text-align: center;
        max-width: 720px;
        margin: 0 auto 48px;
      }
      .kicker {
        display: inline-block;
        background: var(--mb-primary-light);
        color: var(--mb-primary-dark);
        font-weight: 700;
        font-size: 13px;
        padding: 6px 14px;
        border-radius: 999px;
        margin-bottom: 16px;
      }
      h1 {
        font-family: var(--mb-font-display);
        font-size: clamp(30px, 4vw, 44px);
        color: var(--mb-primary-dark);
        margin-bottom: 16px;
      }
      .hero p {
        font-size: 17px;
        line-height: 1.65;
        color: var(--mb-text-muted);
      }
      .pillars {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 24px;
        margin-bottom: 48px;
      }
      .pillar {
        padding: 28px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        .material-symbols-outlined {
          font-size: 34px;
          color: var(--mb-accent);
        }
        h3 {
          font-size: 18px;
          font-weight: 700;
          color: var(--mb-primary-dark);
        }
        p {
          font-size: 14.5px;
          line-height: 1.6;
          color: var(--mb-text-muted);
        }
      }
      .cta-box {
        background: var(--mb-sand);
        border: 1px solid var(--mb-border);
        border-radius: var(--mb-radius-lg);
        padding: 40px 24px;
        text-align: center;
        h2 {
          font-family: var(--mb-font-display);
          color: var(--mb-primary-dark);
          margin-bottom: 20px;
        }
        .btns {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 12px;
        }
      }
    `,
  ],
})
export class AboutComponent {}
