import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IngresoDatos } from './ingreso-datos';

describe('IngresoDatos', () => {
  let component: IngresoDatos;
  let fixture: ComponentFixture<IngresoDatos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IngresoDatos],
    }).compileComponents();

    fixture = TestBed.createComponent(IngresoDatos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
