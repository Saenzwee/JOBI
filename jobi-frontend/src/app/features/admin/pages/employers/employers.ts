import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';

import {
  Observable,
  catchError,
  forkJoin,
  map,
  of,
  switchMap,
  throwError
} from 'rxjs';

import { EmployerProfile } from '../../../../core/models/employer-profile.model';
import { User } from '../../../../core/models/auth.model';

import { EmployerProfileService } from '../../../../core/services/employer-profile.service';
import { UserService } from '../../../../core/services/user.service';

import { normalizeText } from '../../../../shared/utils/text-utils';

interface EmployerRecord {
  user: User;
  profile: EmployerProfile | null;
}

@Component({
  selector: 'app-admin-employers',
  standalone: true,
  templateUrl: './employers.html',
  styleUrl: '../../admin-pages.css'
})
export class AdminEmployers implements OnInit {
  private readonly userService = inject(UserService);
  private readonly profileService = inject(EmployerProfileService);

  readonly employers = signal<EmployerRecord[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly searchText = signal('');
  readonly employerTypeFilter = signal('TODOS');
  readonly selectedEmployer = signal<EmployerRecord | null>(null);

  readonly employerTypes = computed(() => [
    ...new Set(
      this.employers()
        .map(record => record.profile?.employerType)
        .filter((type): type is string => Boolean(type))
    )
  ]);

  readonly filteredEmployers = computed(() => {
    const search = this.normalize(this.searchText());
    const type = this.employerTypeFilter();

    return this.employers().filter(record => {
      const profile = record.profile;

      const searchable = [
        record.user.firstName,
        record.user.lastName,
        record.user.email,
        profile?.companyName,
        profile?.ruc,
        profile?.location
      ].filter(Boolean).join(' ');

      const matchesSearch =
        !search || this.normalize(searchable).includes(search);

      const matchesType =
        type === 'TODOS' || profile?.employerType === type;

      return matchesSearch && matchesType;
    });
  });

  ngOnInit(): void {
    this.loadEmployers();
  }

  loadEmployers(): void {
    this.loading.set(true);
    this.error.set('');

    this.userService.getUsers().pipe(
      map(users => users.filter(
        user => user.roles.includes('EMPLEADOR')
      )),
      switchMap(users => users.length
        ? forkJoin(users.map(user => this.loadEmployerRecord(user)))
        : of([])
      )
    ).subscribe({
      next: employers => {
        this.employers.set(employers);
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);

        this.error.set(
          error instanceof HttpErrorResponse && error.status === 403
            ? 'No tienes permiso para consultar los perfiles de empleadores.'
            : 'No se pudieron cargar los perfiles de empleadores.'
        );
      }
    });
  }

  setSearchText(value: string): void {
    this.searchText.set(value);
  }

  setEmployerTypeFilter(value: string): void {
    this.employerTypeFilter.set(value);
  }

  getEmployerName(record: EmployerRecord): string {
    return record.profile?.companyName
      || `${record.user.firstName} ${record.user.lastName}`;
  }

  formatEmployerType(type: string | null | undefined): string {
    if (!type) {
      return 'Sin perfil registrado';
    }

    const normalized = type.trim().toLocaleUpperCase();

    if (normalized.includes('NATURAL')) {
      return 'Persona natural';
    }

    if (normalized.includes('EMPRESA')) {
      return 'Empresa';
    }

    return type;
  }

  private loadEmployerRecord(
    user: User
  ): Observable<EmployerRecord> {
    return this.profileService.getProfileByUserId(user.id).pipe(
      map(profile => ({ user, profile })),
      catchError((error: unknown) =>
        error instanceof HttpErrorResponse && error.status === 404
          ? of({ user, profile: null })
          : throwError(() => error)
      )
    );
  }

  private normalize(value: string): string {
    return normalizeText(value);
  }
}