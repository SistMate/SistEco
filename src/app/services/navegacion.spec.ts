import { TestBed } from '@angular/core/testing';
import { Navegacion } from './navegacion';

describe('Navegacion', () => {
  it('avanza, retrocede y recuerda la dirección', () => {
    const nav = TestBed.inject(Navegacion);
    expect(nav.actual()).toBe('portada');
    nav.siguiente();
    nav.siguiente();
    expect(nav.actual()).toBe('comparacion');
    expect(nav.direccion()).toBe(1);
    nav.anterior();
    expect(nav.actual()).toBe('que-es');
    expect(nav.direccion()).toBe(-1);
  });

  it('salta a cualquier escena y no se sale de los límites', () => {
    const nav = TestBed.inject(Navegacion);
    nav.anterior();
    expect(nav.indice()).toBe(0);
    nav.irAEscena('formula');
    nav.siguiente();
    expect(nav.actual()).toBe('formula');
    nav.irAEscena('calculadora');
    expect(nav.direccion()).toBe(-1);
  });
});
