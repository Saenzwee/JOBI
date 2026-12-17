import { ActionConfirmation } from '../../../../shared/components/action-confirmation/action-confirmation';
import { ConfirmationAction } from '../../../../shared/components/action-confirmation/confirmation-action';
import { Component, OnInit, DestroyRef, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { getApiErrorMessage } from '../../../../core/utils/api-error';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap, of, catchError } from 'rxjs';
import { JobOffer } from '../../../../core/models/job-offer.model';
import { Application } from '../../../../core/models/application.model';
import { EmploymentType } from '../../../../core/models/job-offer.model';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { AuthService } from '../../../../core/services/auth.service';
import { WorkerProfileService } from '../../../../core/services/worker-profile.service';
import { WorkerProfile } from '../../../../core/models/worker-profile.model';
import { getNameInitials } from '../../../../shared/utils/text-utils';
import { cvFileError } from '../../../../shared/utils/form-validators';

@Component({
  selector: 'app-job-offer-details',
  standalone: true,
  imports: [ActionConfirmation, RouterLink, FormsModule],
  templateUrl: './job-offer-details.html',
  styleUrl: './job-offer-details.css'
})
export class JobOfferDetails implements OnInit {
  readonly confirmation = new ConfirmationAction();

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ofertaService = inject(JobOfferService);
  private readonly postulacionService = inject(ApplicationService);
  private readonly profileService = inject(WorkerProfileService);
  private readonly authService = inject(AuthService);
  private jobOfferVersion = 0;

  readonly jobOffer = signal<JobOffer | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly verificando = signal(false);
  readonly hasProfile = signal(false);
  readonly verificationError = signal('');
  readonly application = signal<Application | null>(null);
  readonly modalOpen = signal(false);
  readonly message = signal('');
  readonly submitting = signal(false);
  readonly applicationError = signal('');
  readonly applicationSuccess = signal('');
  readonly workerProfile = signal<WorkerProfile | null>(null);
  readonly skillsSummary = signal('');
  readonly experienceSummary = signal('');
  readonly availabilitySummary = signal('');
  readonly cvFile = signal<File | null>(null);
  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly esTrabajador = computed(() => this.authService.hasRole('TRABAJADOR'));
  readonly remainingCharacters = computed(() => 2000 - this.message().length);
  readonly fieldErrors = computed(() => ({
    message: this.optionalTextError(this.message(), 2000, 'El mensaje'),
    skills: this.optionalTextError(this.skillsSummary(), 1000, 'Las habilidades'),
    experience: this.optionalTextError(this.experienceSummary(), 2000, 'La experiencia'),
    availability: this.optionalTextError(this.availabilitySummary(), 100, 'La disponibilidad')
  }));

  private optionalTextError(value: string, max: number, label: string): string {
    if (value.length > max) return `${label} no ${label === 'Las habilidades' ? 'pueden' : 'puede'} superar los ${max} caracteres.`;
    if (value !== value.trim()) return 'No ingreses espacios al inicio ni al final.';
    return '';
  }

  readonly canApply = computed(() => {
    const jobOffer = this.jobOffer();
    return jobOffer !== null && jobOffer.employmentType !== null
      && jobOffer.status === 'ACTIVA' && this.isAuthenticated()
      && this.esTrabajador() && this.hasProfile() && !this.application()
      && !this.verificando() && !this.verificationError() && !this.submitting();
  });
  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap(params => {
        this.confirmation.cancel();
        this.jobOfferVersion++;
        const id = Number(params.get('id'));
        this.jobOffer.set(null);
        this.application.set(null);
        this.error.set('');
        this.verificationError.set('');
        this.applicationError.set('');
        this.applicationSuccess.set('');
        this.modalOpen.set(false);
        this.message.set('');
        this.hasProfile.set(false);
        this.verificando.set(false);
        this.submitting.set(false);
        this.workerProfile.set(null);
        this.skillsSummary.set('');
        this.experienceSummary.set('');
        this.availabilitySummary.set('');
        this.cvFile.set(null);
        this.loading.set(true);
        if (!Number.isInteger(id) || id <= 0) {
          this.error.set('El identificador de la oferta no es válido.');
          this.loading.set(false);
          return of(null);
        }
        return this.ofertaService.getJobOfferById(id).pipe(catchError(() => {
          this.error.set('No se pudo cargar la oferta laboral.');
          this.loading.set(false);
          return of(null);
        }));
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(jobOffer => {
      if (jobOffer) {
        this.jobOffer.set(jobOffer);
        this.loading.set(false);
        this.checkApplicationStatus();
      }
    });
  }

  checkApplicationStatus(): void {
    const jobOffer = this.jobOffer();
    const version = this.jobOfferVersion;
    if (!jobOffer || this.verificando()) return;
    this.verificationError.set('');
    this.hasProfile.set(false);
    if (!this.isAuthenticated() || !this.esTrabajador()) return;
    this.verificando.set(true);
    this.profileService.getMyProfile().pipe(
      switchMap(profile => {
        if (version !== this.jobOfferVersion) return of(null);
        this.hasProfile.set(true);
        this.workerProfile.set(profile);
        this.skillsSummary.set(profile.skills ?? '');
        this.experienceSummary.set(
          this.jobOffer()?.employmentType === 'INFORMAL'
            ? profile.practicalExperience ?? ''
            : profile.experience ?? ''
        );
        this.availabilitySummary.set(profile.availability ?? '');
        return this.postulacionService.getMyApplications();
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: applications => {
        if (version !== this.jobOfferVersion) return;
        if (applications) {
          this.application.set(applications.find(item => item.jobOfferId === jobOffer.id) ?? null);
        }
        this.verificando.set(false);
      },
      error: err => {
        if (version !== this.jobOfferVersion) return;
        this.verificando.set(false);
        if (err.status === 404 && !this.hasProfile()) return;
        this.verificationError.set('No se pudo verificar tu historial de postulaciones.');
      }
    });
  }

  signIn(): void {
    void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
  }

  openModal(): void {
    if (!this.isAuthenticated()) { this.signIn(); return; }
    if (!this.canApply()) return;
    this.applicationError.set('');
    this.applicationSuccess.set('');
    this.message.set('');
    this.cvFile.set(null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.submitting()) return;
    this.confirmation.cancel();
    this.modalOpen.set(false);
    this.applicationError.set('');
    this.message.set('');
    this.cvFile.set(null);
  }

  onCvSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.applicationError.set('');

    if (!file) {
      this.cvFile.set(null);
      return;
    }

    const validationError = cvFileError(file);
    if (validationError) {
      this.cvFile.set(null);
      input.value = '';
      this.applicationError.set(validationError);
      return;
    }

    this.cvFile.set(file);
  }

  submitApplication(): void {
    const jobOffer = this.jobOffer();
    const version = this.jobOfferVersion;
    if (!jobOffer || !this.canApply() || !this.modalOpen()) return;
    const cv = this.cvFile();
    if (jobOffer.employmentType === 'FORMAL') {
      const cvError = cv ? cvFileError(cv) : 'Adjunta tu CV en formato PDF para continuar.';
      if (cvError) {
        this.applicationError.set(cvError);
        return;
      }
    }

    const invalidField = Object.values(this.fieldErrors()).find(Boolean);
    if (invalidField) {
      this.applicationError.set(invalidField);
      return;
    }
    const request = {
      jobOfferId: jobOffer.id,
      message: this.message().trim(),
      skills: this.skillsSummary().trim(),
      experience: this.experienceSummary().trim(),
      availability: this.availabilitySummary().trim()
    };

    this.confirmation.request({
      title: '¿Enviar postulación?',
      message: 'El empleador recibirá tus datos y tu postulación quedará pendiente.',
      detail: `${jobOffer.title}\n${jobOffer.companyName}${jobOffer.employmentType === 'FORMAL' && cv ? '\nCV: ' + cv.name : ''}`,
      confirmLabel: 'Enviar postulación'
    }, () => {
      if (version !== this.jobOfferVersion || !this.canApply() || !this.modalOpen()) return;
      this.submitting.set(true);
      this.applicationError.set('');
      this.applicationSuccess.set('');
      this.postulacionService.createApplication(request, jobOffer.employmentType === 'FORMAL' ? cv : null)
        .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: application => {
            if (version !== this.jobOfferVersion) return;
            this.submitting.set(false);
            this.application.set(application);
            this.modalOpen.set(false);
            this.message.set('');
            this.applicationSuccess.set('Tu postulación fue enviada correctamente.');
          },
          error: err => {
            if (version !== this.jobOfferVersion) return;
            this.submitting.set(false);
            switch (err.status) {
              case 400: this.applicationError.set(getApiErrorMessage(err, 'Revisa los datos de tu postulación.')); break;
              case 401: this.applicationError.set('Tu sesión ha expirado. Inicia sesión nuevamente.'); break;
              case 403: this.applicationError.set('No tienes permiso para realizar esta postulación.'); break;
              case 404: this.applicationError.set('No se encontró la oferta o tu perfil profesional.'); break;
              case 409:
                this.modalOpen.set(false);
                this.applicationError.set('No se pudo registrar la postulación. Es posible que ya hayas postulado o que la oferta no esté disponible.');
                this.checkApplicationStatus();
                break;
              default:
                this.modalOpen.set(false);
                this.applicationError.set('No se pudo confirmar el registro. Verifica tu historial antes de volver a intentarlo.');
                this.checkApplicationStatus();
            }
          }
        });
    });
  }

  formatStatus(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  }

  formatSalary(salary: number | null): string {
    if (salary === null || salary === undefined) return 'A convenir';
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 }).format(salary);
  }

  formatEmploymentType(type: EmploymentType | null): string {
    if (type === 'FORMAL') return 'Formal';
    if (type === 'INFORMAL') return 'Informal';
    return 'Pendiente de clasificación';
  }

  getInitials(name: string): string {
    return getNameInitials(name);
  }
}
