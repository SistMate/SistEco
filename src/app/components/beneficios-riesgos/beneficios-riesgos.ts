import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Navegacion } from '../../services/navegacion';
import { Sonido } from '../../services/sonido';
import { Enfocar } from '../../shared/enfocar/enfocar';
import { Opcion, SelectorOpciones } from '../../shared/selector-opciones/selector-opciones';

interface Carta {
  icono: string;
  titulo: string;
  gancho: string;
  detalle: string;
  dato: string;
}

const CARTAS: Record<string, Carta[]> = {
  beneficios: [
    {
      icono: 'trending_up',
      titulo: 'El tiempo trabaja por ti',
      gancho: 'Cuanto antes empiezas, mejor.',
      detalle: 'Cada periodo ganas intereses sobre los intereses anteriores, así que el crecimiento se acelera.',
      dato: '$1,000 al 8 % se vuelven $10,063 en 30 años',
    },
    {
      icono: 'savings',
      titulo: 'Premia la constancia',
      gancho: 'No retirar también es ganar.',
      detalle: 'Si dejas lo ganado en la cuenta, el capital se multiplica solo, sin aportar más.',
      dato: 'Al 8 % tu dinero se duplica en unos 9 años (regla del 72)',
    },
    {
      icono: 'shield',
      titulo: 'Defensa contra la inflación',
      gancho: 'Tu dinero no se queda quieto.',
      detalle: 'Una tasa compuesta mayor que la inflación ayuda a que tu dinero no pierda poder de compra.',
      dato: 'Con 7 % de interés y 4 % de inflación ganas ≈ 2.9 % real al año',
    },
  ],
  riesgos: [
    {
      icono: 'credit_card',
      titulo: 'Deudas que se multiplican',
      gancho: 'El compuesto también cobra.',
      detalle: 'En tarjetas y préstamos los intereses impagos generan más intereses y la deuda crece rápido.',
      dato: 'Una deuda de $1,000 al 36 % anual se duplica en unos 2.3 años',
    },
    {
      icono: 'trending_down',
      titulo: 'Tasa menor que la inflación',
      gancho: 'Crecer en números no basta.',
      detalle: 'Si la inflación supera tu tasa, tu saldo sube pero compra cada vez menos.',
      dato: 'Al 2 % con 5 % de inflación pierdes ≈ 2.9 % de poder de compra al año',
    },
    {
      icono: 'hourglass_empty',
      titulo: 'Exige paciencia',
      gancho: 'Los primeros años parecen lentos.',
      detalle: 'La mayor parte de la ganancia llega al final. Retirar antes de tiempo corta el efecto.',
      dato: 'Al 8 %: $469 en los primeros 5 años y $3,214 en los últimos 5 de 30',
    },
  ],
};

/** Escena: beneficios y riesgos. Interacción: tarjetas que se voltean. */
@Component({
  selector: 'app-beneficios-riesgos',
  imports: [Enfocar, SelectorOpciones],
  templateUrl: './beneficios-riesgos.html',
  styleUrl: './beneficios-riesgos.scss',
})
export class BeneficiosRiesgos {
  protected readonly nav = inject(Navegacion);
  private readonly sonido = inject(Sonido);

  protected readonly grupos: Opcion[] = [
    { valor: 'beneficios', etiqueta: 'Beneficios' },
    { valor: 'riesgos', etiqueta: 'Riesgos' },
  ];
  protected readonly grupo = signal('beneficios');
  protected readonly cartas = computed(() => CARTAS[this.grupo()]);

  /** Cartas volteadas; se reinician al cambiar de grupo. */
  protected readonly volteadas = linkedSignal<string, ReadonlySet<number>>({
    source: this.grupo,
    computation: () => new Set(),
  });

  /** Cartas descubiertas alguna vez en cada grupo (para el contador). */
  private readonly vistas = signal<Record<string, ReadonlySet<number>>>({});
  protected readonly descubiertas = computed(() => this.vistas()[this.grupo()]?.size ?? 0);

  protected voltear(indice: number): void {
    this.sonido.voltear();
    this.volteadas.update((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(indice)) nuevo.delete(indice);
      else nuevo.add(indice);
      return nuevo;
    });
    this.vistas.update((v) => ({
      ...v,
      [this.grupo()]: new Set([...(v[this.grupo()] ?? []), indice]),
    }));
  }
}
