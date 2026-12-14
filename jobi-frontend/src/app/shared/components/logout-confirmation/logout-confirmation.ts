import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  Output
} from '@angular/core';

@Component({
  selector: 'app-logout-confirmation',
  standalone: true,
  templateUrl: './logout-confirmation.html',
  styleUrl: './logout-confirmation.css'
})
export class LogoutConfirmation {
  @Input() isOpen = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  confirmLogout(): void {
    this.confirmed.emit();
  }

  cancelLogout(): void {
    this.cancelled.emit();
  }

  dismissOnBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelLogout();
    }
  }

  @HostListener('document:keydown.escape')
  dismissOnEscape(): void {
    if (this.isOpen) {
      this.cancelLogout();
    }
  }
}
