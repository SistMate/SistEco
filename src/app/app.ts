import { Component, inject } from '@angular/core';
import { BeneficiosRiesgos } from './components/beneficios-riesgos/beneficios-riesgos';
import { Calculadora } from './components/calculadora/calculadora';
import { Comparacion } from './components/comparacion/comparacion';
import { Formula } from './components/formula/formula';
import { Hero } from './components/hero/hero';
import { Navbar } from './components/navbar/navbar';
import { QueEs } from './components/que-es/que-es';
import { MARCA } from './marca';
import { Navegacion } from './services/navegacion';

@Component({
  selector: 'app-root',
  imports: [BeneficiosRiesgos, Calculadora, Comparacion, Formula, Hero, Navbar, QueEs],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly nav = inject(Navegacion);
  protected readonly marca = MARCA;
}
