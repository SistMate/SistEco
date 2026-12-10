import { Component, inject, signal } from '@angular/core';
import { MARCA } from '../../marca';
import { Navegacion } from '../../services/navegacion';
import { Sonido } from '../../services/sonido';
import { Logo } from '../../shared/logo/logo';

/** Menú superior: marca a la izquierda y secciones a la derecha (hamburguesa en celular). */
@Component({
  selector: 'app-navbar',
  imports: [Logo],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
  host: { '(document:keydown.escape)': 'cerrar()' },
})
export class Navbar {
  protected readonly nav = inject(Navegacion);
  protected readonly sonido = inject(Sonido);
  protected readonly marca = MARCA;
  protected readonly abierto = signal(false);

  protected ir(indice: number): void {
    this.abierto.set(false);
    this.nav.irA(indice);
  }

  protected alternarMenu(): void {
    this.abierto.update((a) => !a);
    this.sonido.tic();
  }

  protected cerrar(): void {
    this.abierto.set(false);
  }
}
