import { signal } from '@angular/core';

export interface ConfirmationPrompt {
  title: string;
  message: string;
  detail?: string;
  confirmLabel: string;
  danger?: boolean;
}

/** Mantiene una sola operación pendiente y la ejecuta exclusivamente al confirmar. */
export class ConfirmationAction {
  private readonly current = signal<ConfirmationPrompt | null>(null);
  readonly prompt = this.current.asReadonly();

  private action: (() => void) | null = null;
  private onCancel: (() => void) | null = null;

  request(prompt: ConfirmationPrompt, action: () => void, onCancel?: () => void): void {
    if (this.current()) return;
    this.action = action;
    this.onCancel = onCancel ?? null;
    this.current.set(prompt);
  }

  confirm(): void {
    const action = this.action;
    this.clear();
    action?.();
  }

  cancel(): void {
    const onCancel = this.onCancel;
    this.clear();
    onCancel?.();
  }

  private clear(): void {
    this.action = null;
    this.onCancel = null;
    this.current.set(null);
  }
}
