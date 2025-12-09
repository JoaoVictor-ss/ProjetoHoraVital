import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditarLembretePage } from './editar-lembrete.page';

describe('EditarLembretePage', () => {
  let component: EditarLembretePage;
  let fixture: ComponentFixture<EditarLembretePage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(EditarLembretePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
