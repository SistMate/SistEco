import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CampoInteractivo } from './campo-interactivo';

describe('CampoInteractivo', () => {
  let fixture: ComponentFixture<CampoInteractivo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CampoInteractivo] }).compileComponents();
    fixture = TestBed.createComponent(CampoInteractivo);
    fixture.componentRef.setInput('etiqueta', 'Capital');
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 1000);
    fixture.componentRef.setInput('incremento', 100);
    fixture.componentRef.setInput('atajos', [500]);
    fixture.componentRef.setInput('valor', 950);
    await fixture.whenStable();
  });

  it('suma con + sin pasar del máximo', async () => {
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('[aria-label="Sumar 100"]')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.valor()).toBe(1000);
  });

  it('elige un atajo', async () => {
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('.atajos button')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.valor()).toBe(500);
  });
});
