import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActionConfirmation } from './action-confirmation';

describe('ActionConfirmation', () => {
  let fixture: ComponentFixture<ActionConfirmation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActionConfirmation]
    }).compileComponents();
    fixture = TestBed.createComponent(ActionConfirmation);
    fixture.componentRef.setInput('prompt', {
      title: '¿Publicar oferta laboral?',
      message: 'Confirma la publicación.',
      detail: 'Desarrollador Java',
      confirmLabel: 'Publicar oferta',
      danger: false
    });
    fixture.detectChanges();
  });

  it('should display accessible title, description and detail', () => {
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('action-confirmation-title');
    expect(dialog.querySelector('h2')?.textContent).toContain('¿Publicar oferta laboral?');
    expect(dialog.querySelector('.action-detail')?.textContent).toContain('Desarrollador Java');
    expect(dialog.querySelector('.action-confirm')?.textContent).toContain('Publicar oferta');
  });

  it('should emit confirmation when the confirm button is pressed', () => {
    const event = vi.fn();
    fixture.componentInstance.confirmed.subscribe(event);
    fixture.nativeElement.querySelector('.action-confirm').click();
    expect(event).toHaveBeenCalledTimes(1);
  });

  it('should emit cancellation when the return button is pressed', () => {
    const event = vi.fn();
    fixture.componentInstance.cancelled.subscribe(event);
    fixture.nativeElement.querySelector('.action-cancel').click();
    expect(event).toHaveBeenCalledTimes(1);
  });

  it('should dismiss on Escape without confirming', () => {
    const cancelled = vi.fn();
    const confirmed = vi.fn();
    fixture.componentInstance.cancelled.subscribe(cancelled);
    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.nativeElement.querySelector('dialog').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    );
    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(confirmed).not.toHaveBeenCalled();
  });

  it('should dismiss by native cancel event and ignore clicks inside the card', () => {
    const cancelled = vi.fn();
    fixture.componentInstance.cancelled.subscribe(cancelled);
    fixture.nativeElement.querySelector('.action-card').click();
    expect(cancelled).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('dialog').dispatchEvent(
      new Event('cancel', { cancelable: true })
    );
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it('should cancel on backdrop click', () => {
    const cancelled = vi.fn();
    fixture.componentInstance.cancelled.subscribe(cancelled);
    fixture.nativeElement.querySelector('dialog').click();
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it('should use danger style for destructive operations', () => {
    fixture.componentRef.setInput('prompt', {
      title: '¿Cerrar oferta?',
      message: 'No recibirá nuevas postulaciones.',
      confirmLabel: 'Cerrar oferta',
      danger: true
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.action-card.danger')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.action-detail')).toBeNull();
  });
});
