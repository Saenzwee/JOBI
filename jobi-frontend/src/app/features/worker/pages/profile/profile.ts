import { ActionConfirmation } from '../../../../shared/components/action-confirmation/action-confirmation';
import { ConfirmationAction } from '../../../../shared/components/action-confirmation/confirmation-action';
import {
  Component,
  OnInit,
  inject,
  signal,
  computed
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { noEdgeWhitespace } from '../../../../shared/utils/form-validators';

import { AuthService } from '../../../../core/services/auth.service';

import {
  WorkerProfileService
} from '../../../../core/services/worker-profile.service';

import {
  WorkerProfile,
  WorkerProfileRequest
} from '../../../../core/models/worker-profile.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    ActionConfirmation,
    ReactiveFormsModule,
    RouterLink,
    DatePipe
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  readonly confirmation = new ConfirmationAction();


  private readonly fb = inject(FormBuilder);

  private readonly profileService =
    inject(WorkerProfileService);

  readonly authService = inject(AuthService);

  readonly profile = signal<WorkerProfile | null>(null);

  readonly loading = signal(true);

  readonly saving = signal(false);

  readonly editing = signal(false);

  readonly error = signal('');

  readonly errorCarga = signal('');

  readonly success = signal('');

  readonly user = this.authService.currentUser;

  readonly hasProfile = computed(
    () => this.profile() !== null
  );

  readonly fullName = computed(() => {

    const user = this.user();

    return user
      ? `${user.firstName} ${user.lastName}`
      : 'Trabajador';

  });

  readonly initials = computed(() => {

    const user = this.user();

    if (!user) {
      return 'TR';
    }

    return (
      user.firstName.charAt(0) +
      user.lastName.charAt(0)
    ).toUpperCase();

  });

  readonly availabilityOptions = [
    {
      value: 'TIEMPO_COMPLETO',
      label: 'Tiempo completo'
    },
    {
      value: 'MEDIO_TIEMPO',
      label: 'Medio tiempo'
    },
    {
      value: 'POR_HORAS',
      label: 'Por horas'
    },
    {
      value: 'FINES_DE_SEMANA',
      label: 'Fines de semana'
    },
    {
      value: 'FLEXIBLE',
      label: 'Horario flexible'
    }
  ];

  readonly form = this.fb.nonNullable.group({

    occupation: [
      '',
      [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(/\p{L}/u),
        noEdgeWhitespace
      ]
    ],

    description: [
      '',
      [
        Validators.maxLength(2000),
        noEdgeWhitespace
      ]
    ],

    skills: [
      '',
      [
        Validators.maxLength(1000),
        noEdgeWhitespace
      ]
    ],

    experience: [
      '',
      [
        Validators.maxLength(2000),
        noEdgeWhitespace
      ]
    ],

    practicalExperience: [
      '',
      [
        Validators.maxLength(2000),
        noEdgeWhitespace
      ]
    ],

    location: [
      '',
      [
        Validators.maxLength(100),
        noEdgeWhitespace
      ]
    ],

    availability: [
      '',
      [
        Validators.maxLength(100),
        noEdgeWhitespace
      ]
    ]

  });

  readonly profilePercentage = computed(() => {

    const profile = this.profile();

    if (!profile) {
      return 0;
    }

    const campos = [
      profile.occupation,
      profile.description,
      profile.skills,
      profile.experience,
      profile.practicalExperience,
      profile.location,
      profile.availability
    ];

    const completedFields = campos.filter(
      campo => campo !== null && campo.trim() !== ''
    ).length;

    return Math.round(
      (completedFields / campos.length) * 100
    );

  });

  readonly profileStatus = computed(() => {

    const percentage = this.profilePercentage();

    if (percentage === 100) {
      return 'Perfil completo';
    }

    if (percentage >= 67) {
      return 'Perfil avanzado';
    }

    if (percentage > 0) {
      return 'Perfil incompleto';
    }

    return 'Perfil sin completar';

  });

  readonly skillsList = computed(() => {

    const skills = this.profile()?.skills;

    if (!skills) {
      return [];
    }

    return [...new Set(
      skills
        .split(/[,;\n]+/)
        .map(habilidad => habilidad.trim())
        .filter(habilidad => habilidad.length > 0)
    )];

  });

  ngOnInit(): void {

    this.loadProfile();

  }

  loadProfile(): void {

    this.loading.set(true);
    this.error.set('');
    this.errorCarga.set('');
    this.success.set('');

    this.form.disable();

    this.profileService.getMyProfile().subscribe({

      next: (response) => {

        this.profile.set(response);

        this.loadFormData(response);

        this.editing.set(false);

        this.form.disable();

        this.loading.set(false);

      },

      error: (error) => {

        this.loading.set(false);

        if (error.status === 404) {

          this.profile.set(null);

          this.form.reset();

          this.form.enable();

          this.editing.set(true);

          return;

        }

        this.editing.set(false);

        this.errorCarga.set(
          'No se pudo cargar tu perfil profesional. Inténtalo nuevamente.'
        );

      }

    });

  }

  private loadFormData(
    profile: WorkerProfile
  ): void {

    this.form.reset({

      occupation: profile.occupation ?? '',

      description: profile.description ?? '',

      skills: profile.skills ?? '',

      experience: profile.experience ?? '',

      practicalExperience: profile.practicalExperience ?? '',

      location: profile.location ?? '',

      availability: profile.availability ?? ''

    });

  }

  enableEditing(): void {

    if (
      this.loading() ||
      this.saving() ||
      this.errorCarga()
    ) {
      return;
    }

    this.error.set('');
    this.success.set('');

    this.editing.set(true);

    this.form.enable();

  }

  cancelEditing(): void {

    if (this.saving()) {
      return;
    }

    this.confirmation.cancel();
    const perfilActual = this.profile();

    this.error.set('');
    this.success.set('');

    if (perfilActual) {

      this.loadFormData(perfilActual);

      this.editing.set(false);

      this.form.disable();

    } else {

      this.form.reset();

      this.form.enable();

      this.editing.set(true);

    }

  }

  saveProfile(): void {

    if (
      this.saving() ||
      this.loading() ||
      this.errorCarga() ||
      !this.editing()
    ) {
      return;
    }

    this.error.set('');
    this.success.set('');

    if (this.form.invalid) {

      this.form.markAllAsTouched();

      this.error.set(
        'Revisa los campos del formulario.'
      );

      return;

    }

    const valores = this.form.getRawValue();

    const request: WorkerProfileRequest = {

      occupation: valores.occupation.trim(),

      description: valores.description.trim(),

      skills: valores.skills.trim(),

      experience: valores.experience.trim(),

      practicalExperience: valores.practicalExperience.trim(),

      location: valores.location.trim(),

      availability: valores.availability.trim()

    };

    const perfilExistente = this.hasProfile();

    this.confirmation.request({
      title: perfilExistente ? '¿Guardar cambios?' : '¿Crear perfil profesional?',
      message: 'Confirma que la información de tu perfil es correcta.',
      detail: request.occupation,
      confirmLabel: 'Guardar perfil'
    }, () => {
      if (this.saving() || !this.editing() || this.loading()) return;
      this.saving.set(true);

      this.form.disable();

      const peticion = perfilExistente

        ? this.profileService.updateProfile(request)

        : this.profileService.createProfile(request);

      peticion.subscribe({

        next: (response) => {

          this.profile.set(response);

          this.loadFormData(response);

          this.saving.set(false);

          this.editing.set(false);

          this.form.disable();

          this.success.set(

            perfilExistente

              ? 'Tu perfil profesional se actualizó correctamente.'

              : 'Tu perfil profesional se creó correctamente.'

          );

        },

        error: (error) => {

          this.saving.set(false);

          this.form.enable();

          switch (error.status) {

            case 400:

              this.error.set(
                'Los datos ingresados no son válidos.'
              );

              break;

            case 401:

              this.error.set(
                'Tu sesión ha expirado. Inicia sesión nuevamente.'
              );

              break;

            case 403:

              this.error.set(
                'No tienes permiso para realizar esta operación.'
              );

              break;

            case 404:

              this.error.set(
                'No se encontró tu perfil profesional. Recarga el perfil.'
              );

              break;

            case 409:

              this.error.set(
                'Ya existe un perfil registrado. Recarga el perfil antes de continuar.'
              );

              break;

            case 0:

              this.error.set(
                'No se pudo establecer conexión con el servidor.'
              );

              break;

            default:

              this.error.set(
                'Ocurrió un error al guardar tu perfil.'
              );

          }

        }

      });
    });
  }

  getAvailabilityLabel(
    availability: string | null | undefined
  ): string {

    if (!availability) {
      return 'No especificada';
    }

    const opcion = this.availabilityOptions.find(
      item => item.value === availability
    );

    return opcion?.label
      ?? availability.replaceAll('_', ' ');

  }

  isFieldInvalid(
    campo: keyof WorkerProfileRequest
  ): boolean {

    const control = this.form.controls[campo];

    return control.invalid &&
      (control.touched || control.dirty);

  }

}