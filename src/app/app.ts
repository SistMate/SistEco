import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BeneficiosRiesgos } from './components/beneficios-riesgos/beneficios-riesgos';
import { Calculadora } from './components/calculadora/calculadora';
import { Comparacion } from './components/comparacion/comparacion';
import { Formula } from './components/formula/formula';
import { Hero } from './components/hero/hero';
import { Intro } from './components/intro/intro';
import { Navbar } from './components/navbar/navbar';
import { QueEs } from './components/que-es/que-es';
import { MARCA } from './marca';
import { Navegacion } from './services/navegacion';

@Component({
  selector: 'app-root',
  imports: [BeneficiosRiesgos, Calculadora, Comparacion, Formula, Hero, Intro, Navbar, QueEs],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly nav = inject(Navegacion);
  protected readonly marca = MARCA;
  private readonly documento = inject(DOCUMENT);

  /** La intro del logo se muestra cada vez que se abre la página. */
  protected readonly intro = signal(true);

  protected terminarIntro(): void {
    if (!this.intro()) return;
    this.intro.set(false);
    // La portada estaba inerte bajo la intro: ahora el foco pasa a su título.
    setTimeout(() => this.documento.querySelector<HTMLElement>('app-hero h1')?.focus({ preventScroll: true }));
  }
}
