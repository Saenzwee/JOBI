import { ActionConfirmation } from '../../../../shared/components/action-confirmation/action-confirmation';
import { ConfirmationAction } from '../../../../shared/components/action-confirmation/confirmation-action';
import {
  Component,
  OnInit,
  inject,
  signal,
  computed
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  Application,
  ApplicationStatus
} from '../../../../core/models/application.model';

import {
  ApplicationService
} from '../../../../core/services/application.service';

import { downloadBlob } from '../../../../shared/utils/download-blob';
import { getNameInitials } from '../../../../shared/utils/text-utils';
import { cvFileError } from '../../../../shared/utils/form-validators';

@Component({
  selector: 'app-applications',
  standalone: true,
  imports: [ActionConfirmation, DatePipe, RouterLink],
  templateUrl: './applications.html',
  styleUrl: './applications.css'
})
export class Applications implements OnInit {
  readonly confirmation = new ConfirmationAction();


  private readonly postulacionService =
    inject(ApplicationService);

  readonly applications = signal<Application[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly success = signal('');
  readonly filter = signal('TODAS');

  readonly selectedApplication = signal<Application | null>(null);
  readonly cancelling = signal(false);
  readonly downloadingCvId = signal<number | null>(null);
  readonly replacingCvId = signal<number | null>(null);
  readonly cvError = signal('');

  readonly filters = [
    { value: 'TODAS', name: 'Todas' },
    { value: 'PENDIENTE', name: 'Pendientes' },
    { value: 'ACEPTADA', name: 'Aceptadas' },
    { value: 'RECHAZADA', name: 'Rechazadas' },
    { value: 'CANCELADA', name: 'Canceladas' }
  ];

  readonly total = computed(
    () => this.applications().length
  );

  readonly pending = computed(
    () => this.countByStatus('PENDIENTE')
  );

  readonly accepted = computed(
    () => this.countByStatus('ACEPTADA')
  );

  readonly rejected = computed(
    () => this.countByStatus('RECHAZADA')
  );

  readonly cancelled = computed(
    () => this.countByStatus('CANCELADA')
  );

  readonly filteredApplications = computed(() => {
    const filter = this.filter();

    return this.applications().filter(
      application =>
        filter === 'TODAS' ||
        application.status === filter
    );
  });

  ngOnInit(): void {
    this.loadApplications();
  }

  loadApplications(): void {
    this.loading.set(true);
    this.error.set('');

    this.postulacionService
      .getMyApplications()
      .subscribe({
        next: applications => {
          this.applications.set(applications);
          this.loading.set(false);
        },
        error: err => {
          this.loading.set(false);

          if (err.status === 404) {
            this.error.set(
              'No se encontró tu perfil profesional.'
            );
          } else {
            this.error.set(
              'No se pudieron cargar tus postulaciones.'
            );
          }
        }
      });
  }

  countByStatus(status: ApplicationStatus): number {
    return this.applications().filter(
      application => application.status === status
    ).length;
  }

  changeFilter(filter: string): void {
    this.filter.set(filter);
  }

  openConfirmation(application: Application): void {
    if (application.status !== 'PENDIENTE') {
      return;
    }

    this.error.set('');
    this.success.set('');
    this.selectedApplication.set(application);
  }

  closeConfirmation(): void {
    if (!this.cancelling()) {
      this.selectedApplication.set(null);
    }
  }

  confirmCancellation(): void {
    const application = this.selectedApplication();

    if (!application || this.cancelling()) {
      return;
    }

    this.cancelling.set(true);
    this.error.set('');
    this.success.set('');

    this.postulacionService
      .cancelMyApplication(application.id)
      .subscribe({
        next: actualizada => {
          this.applications.update(
            applications => applications.map(
              item => item.id === actualizada.id
                ? actualizada
                : item
            )
          );

          this.cancelling.set(false);
          this.selectedApplication.set(null);

          this.success.set(
            'La postulación se canceló correctamente.'
          );
        },
        error: err => {
          this.cancelling.set(false);
          this.selectedApplication.set(null);

          if (err.status === 409) {
            this.error.set(
              'La postulación ya no se encuentra pendiente.'
            );
          } else {
            this.error.set(
              'No se pudo confirmar la cancelación. Actualiza la lista para verificar su estado.'
            );
          }
        }
      });
  }

  getInitials(name: string): string {
    return getNameInitials(name);
  }

  formatStatus(status: string): string {
    return status.charAt(0).toUpperCase() +
      status.slice(1).toLowerCase();
  }

  downloadCv(application: Application): void {
    if (application.employmentType !== 'FORMAL'
        || !application.cvAvailable
        || this.downloadingCvId() !== null) {
      return;
    }

    this.cvError.set('');
    this.downloadingCvId.set(application.id);

    this.postulacionService.downloadCv(application.id).subscribe({
      next: blob => {
        downloadBlob(
          blob,
          application.cvFileName ?? `CV-postulacion-${application.id}.pdf`
        );

        this.downloadingCvId.set(null);
      },
      error: error => {
        this.cvError.set(
          error.status === 403
            ? 'No tienes permiso para descargar este CV.'
            : 'No se pudo descargar el CV. Inténtalo nuevamente.'
        );

        this.downloadingCvId.set(null);
      }
    });
  }

  replaceCv(application: Application, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    if (!file) return;

    this.cvError.set('');

    if (application.employmentType !== 'FORMAL'
        || application.status !== 'PENDIENTE'
        || this.replacingCvId() !== null) {
      input.value = '';
      return;
    }

    const validationError = cvFileError(file);
    if (validationError) {
      input.value = '';
      this.cvError.set(validationError);
      return;
    }

    this.confirmation.request({
      title: '¿Actualizar CV?',
      message: 'Se guardará el PDF seleccionado para esta postulación.',
      detail: file.name,
      confirmLabel: 'Actualizar CV'
    }, () => {
      if (this.replacingCvId() !== null) { input.value = ''; return; }
      this.replacingCvId.set(application.id);

      this.postulacionService
        .replaceMyApplicationCv(application.id, file)
        .subscribe({
          next: updated => {
            this.applications.update(items =>
              items.map(item => item.id === updated.id ? updated : item)
            );

            this.replacingCvId.set(null);
            this.success.set('El CV se reemplazó correctamente.');
            input.value = '';
          },
          error: error => {
            this.replacingCvId.set(null);
            input.value = '';

            this.cvError.set(
              error.status === 400
                ? 'El archivo no es un PDF válido o supera los 5 MiB.'
                : error.status === 403
                  ? 'No tienes permiso para reemplazar este CV.'
                  : error.status === 404
                    ? 'No se encontró la postulación.'
                    : error.status === 409
                      ? 'Solo puedes reemplazar el CV mientras la postulación esté pendiente.'
                      : 'No se pudo reemplazar el CV. Inténtalo nuevamente.'
            );
          }
        });
    }, () => { input.value = ''; });
  }
}