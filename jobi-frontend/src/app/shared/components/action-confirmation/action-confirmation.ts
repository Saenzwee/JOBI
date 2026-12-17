import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  input,
  output
} from '@angular/core';
import { ConfirmationPrompt } from './confirmation-action';

@Component({
  selector: 'app-action-confirmation',
  standalone: true,
  templateUrl: './action-confirmation.html',
  styleUrl: './action-confirmation.css'
})
export class ActionConfirmation implements AfterViewInit, OnDestroy {
  readonly prompt = input.required<ConfirmationPrompt>();
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  @ViewChild('dialog', { static: true }) private dialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('cancelButton', { static: true }) private cancelButton!: ElementRef<HTMLButtonElement>;
  private previousFocus: HTMLElement | null = null;

  ngAfterViewInit(): void {
    const element = this.dialog.nativeElement;
    const active = element.ownerDocument.activeElement;
    this.previousFocus = active instanceof HTMLElement ? active : null;

    if (typeof element.showModal === 'function') {
      element.showModal();
    }
    if (!element.open) {
      // Entornos de prueba sin implementación nativa de HTMLDialogElement.
      element.setAttribute('open', '');
    }
    this.cancelButton.nativeElement.focus();
  }

  ngOnDestroy(): void {
    const element = this.dialog?.nativeElement;
    if (element?.open) {
      if (typeof element.close === 'function') element.close();
      else element.removeAttribute('open');
    }
    if (this.previousFocus?.isConnected) this.previousFocus.focus();
  }

  dismissOnBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.cancelled.emit();
  }

  dismissOnCancel(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }

  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.cancelled.emit();
    }
  }
}
