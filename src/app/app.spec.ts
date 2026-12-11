import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { MARCA } from './marca';
import { Navegacion } from './services/navegacion';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      animationsEnabled: false,
    }).compileComponents();
  });

  it('muestra la intro del logo al entrar y se puede saltar', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-intro app-logo-completo')).toBeTruthy();
    el.querySelector<HTMLButtonElement>('app-intro .saltar')!.click();
    await fixture.whenStable();
    expect(el.querySelector('app-intro')).toBeNull();
  });

  it('muestra la portada sin menú y con la marca de agua', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('trabaje por ti');
    expect(el.querySelector('app-navbar')).toBeNull();
    expect(el.querySelector('.marca-agua')?.textContent).toContain(MARCA.creditos);
  });

  it('al pulsar Iniciar aparece el menú con la sección actual resaltada', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('app-hero button.iniciar')!.click();
    await fixture.whenStable();
    expect(TestBed.inject(Navegacion).actual()).toBe('que-es');
    expect(el.querySelector('app-que-es')).toBeTruthy();
    const actual = el.querySelector('app-navbar [aria-current="page"]');
    expect(actual?.textContent).toContain('¿Qué es?');
  });

  it('el menú lleva a cualquier sección', async () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(Navegacion).irAEscena('que-es');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const botones = [...el.querySelectorAll<HTMLButtonElement>('app-navbar .menu button')];
    botones.find((b) => b.textContent?.includes('Fórmula'))!.click();
    await fixture.whenStable();
    expect(el.querySelector('app-formula')).toBeTruthy();
  });
});
