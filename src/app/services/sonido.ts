import { DOCUMENT } from '@angular/common';
import { Service, inject, signal } from '@angular/core';

interface Nota {
  frecuencia: number;
  hasta?: number;
  inicio?: number;
  duracion: number;
  volumen?: number;
  onda?: OscillatorType;
}

const CLAVE = 'redito-sonido';

/**
 * Efectos de sonido sintetizados con Web Audio (no usa archivos).
 * Solo suenan tras una acción de la persona y se pueden silenciar.
 */
@Service()
export class Sonido {
  private readonly ventana = inject(DOCUMENT).defaultView;
  private ctx: AudioContext | null = null;

  readonly activo = signal(this.leerPreferencia());

  alternar(): void {
    this.activo.update((a) => !a);
    try {
      this.ventana?.localStorage.setItem(CLAVE, this.activo() ? 'si' : 'no');
    } catch {
      /* almacenamiento no disponible: solo se recuerda en esta visita */
    }
    this.tic();
  }

  /** Tintineo de moneda: dos golpes metálicos. */
  moneda(): void {
    const c = this.contexto();
    if (!c) return;
    this.tintineo(c, 0, 1480, 0.14);
    this.tintineo(c, 0.085, 1960, 0.12);
  }

  /** Cambio de escena o de paso: un "pop" suave ascendente. */
  paso(): void {
    const c = this.contexto();
    if (c) this.nota(c, { frecuencia: 380, hasta: 640, duracion: 0.13, volumen: 0.07 });
  }

  /** Clic corto para chips, botones + / − y selecciones. */
  tic(): void {
    const c = this.contexto();
    if (c) this.nota(c, { frecuencia: 1150, duracion: 0.05, volumen: 0.045, onda: 'triangle' });
  }

  /** Tarjeta que se voltea: un soplido corto. */
  voltear(): void {
    const c = this.contexto();
    if (!c) return;
    const t = c.currentTime;
    const largo = 0.2;
    const buffer = c.createBuffer(1, Math.floor(c.sampleRate * largo), c.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let k = 0; k < datos.length; k++) datos[k] = Math.random() * 2 - 1;
    const ruido = c.createBufferSource();
    ruido.buffer = buffer;
    const filtro = c.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.Q.value = 1.2;
    filtro.frequency.setValueAtTime(700, t);
    filtro.frequency.exponentialRampToValueAtTime(3200, t + largo);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + largo);
    ruido.connect(filtro).connect(g).connect(c.destination);
    ruido.start(t);
  }

  /** Monedas que caen mientras se calcula. */
  calcular(): void {
    const c = this.contexto();
    if (!c) return;
    for (let k = 0; k < 6; k++) this.tintineo(c, k * 0.16, 1250 + k * 95, 0.08);
  }

  /** Resultado listo: arpegio corto y brillante. */
  exito(): void {
    const c = this.contexto();
    if (!c) return;
    [784, 988, 1175, 1568].forEach((f, k) =>
      this.nota(c, { frecuencia: f, inicio: k * 0.085, duracion: 0.4, volumen: 0.08, onda: 'triangle' }),
    );
  }

  private leerPreferencia(): boolean {
    try {
      return this.ventana?.localStorage.getItem(CLAVE) !== 'no';
    } catch {
      return true;
    }
  }

  private contexto(): AudioContext | null {
    const v = this.ventana;
    if (!this.activo() || !v || typeof v.AudioContext !== 'function') return null;
    this.ctx ??= new v.AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Golpe metálico: parciales inarmónicas que se apagan rápido. */
  private tintineo(c: AudioContext, inicio: number, base: number, volumen: number): void {
    [1, 2.76, 5.4].forEach((k, j) =>
      this.nota(c, { frecuencia: base * k, inicio, duracion: 0.5 - j * 0.12, volumen: volumen / (j + 1) }),
    );
  }

  private nota(c: AudioContext, n: Nota): void {
    const t = c.currentTime + (n.inicio ?? 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = n.onda ?? 'sine';
    osc.frequency.setValueAtTime(n.frecuencia, t);
    if (n.hasta) osc.frequency.exponentialRampToValueAtTime(n.hasta, t + n.duracion);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(n.volumen ?? 0.1, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + n.duracion);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + n.duracion + 0.02);
  }
}
