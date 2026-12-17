import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ActivatedRoute,
  Router,
  provideRouter,
  convertToParamMap
} from '@angular/router';

import { of, throwError, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EmployerJobOffers } from './job-offers';
import { EmployerContextService } from '../../services/employer-context.service';
import { JobOfferService } from '../../../../core/services/job-offer.service';
import { ApplicationService } from '../../../../core/services/application.service';
import { EmployerJobOffer } from '../../../../core/models/job-offer.model';
import { localDate } from '../../../../shared/utils/form-validators';

describe('EmployerJobOffers', () => {

  let component: EmployerJobOffers;
  let fixture: ComponentFixture<EmployerJobOffers>;

  const future = new Date();
  future.setDate(future.getDate() + 30);
  const futureDeadline = localDate(future);

  const offer = {
    id: 1,
    employerId: 10,
    title: 'Desarrollador Java',
    description: 'Desarrollo de aplicaciones',
    category: 'Tecnologia',
    location: 'Abancay',
    modality: 'PRESENCIAL',
    employmentType: 'FORMAL',
    availability: 'Tiempo completo',
    salary: 1500,
    salaryType: 'MENSUAL',
    deadline: futureDeadline,
    status: 'ACTIVA',
    publishedAt: '2026-12-14T10:00:00'
  } as EmployerJobOffer;

  const anotherOffer = {
    ...offer,
    id: 2
  };

  const contextService = {
    loadContext: vi.fn()
  };

  const jobOfferService = {
    getEmployerJobOfferById: vi.fn(),
    createJobOffer: vi.fn(),
    updateEmploymentType: vi.fn(),
    updateJobOffer: vi.fn(),
    updateStatus: vi.fn(),
    deleteJobOffer: vi.fn()
  };

  const applicationService = {
    getApplicationsByJobOffer: vi.fn()
  };

  const route = {
    snapshot: {
      paramMap: convertToParamMap({})
    }
  };

  function httpError(status: number) {
    return throwError(() =>
      new HttpErrorResponse({
        status,
        statusText: 'Error'
      })
    );
  }

  function genericError() {
    return throwError(() => new Error('Error de prueba'));
  }

  function selectOffer(
    selected: EmployerJobOffer = offer
  ) {
    component.selectedOffer.set(selected);
    component.offers.set([selected, anotherOffer]);
    component.employerId.set(10);
  }

  function fillForm() {
    component.form.patchValue({
      title: 'Desarrollador Java',
      description: 'Desarrollo de aplicaciones',
      category: 'Tecnologia',
      location: 'Abancay',
      modality: 'PRESENCIAL',
      employmentType: 'FORMAL',
      availability: 'Tiempo completo',
      salary: '1500',
      salaryType: 'MENSUAL',
      deadline: futureDeadline
    });
  }

  beforeEach(() => {

    vi.resetAllMocks();

    route.snapshot.paramMap = convertToParamMap({});

    contextService.loadContext.mockReturnValue(
      of({
        profile: { id: 10 },
        jobOffers: [offer, anotherOffer]
      })
    );

    jobOfferService.getEmployerJobOfferById
      .mockReturnValue(of(offer));

    jobOfferService.createJobOffer
      .mockReturnValue(of(offer));

    jobOfferService.updateEmploymentType
      .mockReturnValue(
        of({ ...offer, employmentType: 'INFORMAL' })
      );

    jobOfferService.updateJobOffer
      .mockReturnValue(of(offer));

    jobOfferService.updateStatus
      .mockReturnValue(of(offer));

    jobOfferService.deleteJobOffer
      .mockReturnValue(of(undefined));

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(of([]));

    TestBed.configureTestingModule({
      imports: [EmployerJobOffers],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: route
        },
        {
          provide: EmployerContextService,
          useValue: contextService
        },
        {
          provide: JobOfferService,
          useValue: jobOfferService
        },
        {
          provide: ApplicationService,
          useValue: applicationService
        }
      ]
    });

    fixture = TestBed.createComponent(
      EmployerJobOffers
    );

    component = fixture.componentInstance;

    vi.spyOn(
      TestBed.inject(Router),
      'navigate'
    ).mockResolvedValue(true);

  });

  // ==========================================
  // INICIALIZACION Y LISTADO
  // ==========================================

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load employer offers on initialization', () => {

    component.ngOnInit();

    expect(component.employerId()).toBe(10);
    expect(component.offers()).toEqual([
      offer,
      anotherOffer
    ]);
    expect(component.loading()).toBe(false);
    expect(component.detailMode()).toBe(false);

  });

  it('should initialize detail mode', () => {

    route.snapshot.paramMap = convertToParamMap({
      id: '1'
    });

    component.ngOnInit();

    expect(component.detailMode()).toBe(true);

    expect(
      jobOfferService.getEmployerJobOfferById
    ).toHaveBeenCalledWith(1);

    expect(component.selectedOffer()).toEqual(offer);

  });

  it.each([
    'abc',
    '0',
    '-1',
    '1.5',
    '9007199254740992'
  ])('should reject invalid offer id %s', id => {

    component.loadOffers(id);

    expect(component.loadError()).toBe(
      'La oferta solicitada no es válida.'
    );

    expect(component.loading()).toBe(false);

    expect(
      jobOfferService.getEmployerJobOfferById
    ).not.toHaveBeenCalled();

  });

  it('should clear previous messages when loading', () => {

    component.loadError.set('Error anterior');
    component.success.set('Mensaje anterior');

    component.loadOffers(null);

    expect(component.loadError()).toBe('');
    expect(component.success()).toBe('');

  });

  it('should handle forbidden employer offers', () => {

    contextService.loadContext.mockReturnValue(
      httpError(403)
    );

    component.loadOffers(null);

    expect(component.loadError()).toBe(
      'No tienes permiso para consultar estas ofertas.'
    );

    expect(component.loading()).toBe(false);

  });

  it('should handle generic context errors', () => {

    contextService.loadContext.mockReturnValue(
      genericError()
    );

    component.loadOffers(null);

    expect(component.loadError()).toContain(
      'No se pudieron cargar tus ofertas'
    );

    expect(component.loading()).toBe(false);

  });

  it('should handle other HTTP context errors', () => {

    contextService.loadContext.mockReturnValue(
      httpError(500)
    );

    component.loadOffers(null);

    expect(component.loadError()).toContain(
      'No se pudieron cargar tus ofertas'
    );

  });

  // ==========================================
  // DETALLE DE OFERTAS
  // ==========================================

  it('should load details without applications', () => {

    component.employerId.set(10);

    component.loadOfferDetails(1);

    expect(component.selectedOffer()).toEqual(offer);
    expect(component.selectedEmploymentType()).toBe('FORMAL');
    expect(component.hasApplications()).toBe(false);
    expect(component.checkingApplications()).toBe(false);
    expect(component.loading()).toBe(false);

  });

  it('should detect existing applications', () => {

    component.employerId.set(10);

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(of([{ id: 1 }]));

    component.loadOfferDetails(1);

    expect(component.hasApplications()).toBe(true);

  });

  it('should reject offers belonging to another employer', () => {

    component.employerId.set(99);

    component.loadOfferDetails(1);

    expect(component.selectedOffer()).toBeNull();

    expect(component.loadError()).toBe(
      'No se encontró la oferta solicitada.'
    );

    expect(
      applicationService.getApplicationsByJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should handle unclassified offers', () => {

    component.employerId.set(10);

    jobOfferService.getEmployerJobOfferById
      .mockReturnValue(
        of({ ...offer, employmentType: null })
      );

    component.loadOfferDetails(1);

    expect(component.selectedEmploymentType()).toBe('');

  });

  it('should prevent classification changes when applications cannot be verified', () => {

    component.employerId.set(10);

    applicationService.getApplicationsByJobOffer
      .mockReturnValue(genericError());

    component.loadOfferDetails(1);

    expect(component.hasApplications()).toBe(true);

    expect(component.checkingApplications()).toBe(false);

    expect(component.employmentTypeError()).toContain(
      'No se pudo verificar'
    );

  });

  it('should handle missing offer details', () => {

    jobOfferService.getEmployerJobOfferById
      .mockReturnValue(httpError(404));

    component.loadOfferDetails(999);

    expect(component.loadError()).toBe(
      'No se encontró la oferta solicitada.'
    );

    expect(component.loading()).toBe(false);

  });

  it.each([403, 500])(
    'should handle detail HTTP error %s',
    status => {

      jobOfferService.getEmployerJobOfferById
        .mockReturnValue(httpError(status));

      component.loadOfferDetails(1);

      expect(component.loadError()).toContain(
        'No se pudo consultar la oferta'
      );

    }
  );

  it('should handle generic detail errors', () => {

    jobOfferService.getEmployerJobOfferById
      .mockReturnValue(genericError());

    component.loadOfferDetails(1);

    expect(component.loadError()).toContain(
      'No se pudo consultar la oferta'
    );

  });

  // ==========================================
  // VALIDACION DEL FORMULARIO
  // ==========================================

  it('should reject an empty form', () => {

    component.createOffer();
    component.confirmation.confirm();

    expect(component.form.invalid).toBe(true);
    expect(component.form.controls.title.touched).toBe(true);

    expect(
      jobOfferService.createJobOffer
    ).not.toHaveBeenCalled();

  });

  it.each([
    'title',
    'description',
    'category',
    'location',
    'modality'
  ] as const)(
    'should reject whitespace in required field %s',
    field => {

      fillForm();

      component.form.controls[field].setValue('   ');

      expect(component.form.invalid).toBe(true);

      component.createOffer();
      component.confirmation.confirm();

      expect(
        jobOfferService.createJobOffer
      ).not.toHaveBeenCalled();

    }
  );

  it.each([
    '0',
    '-100',
    'abc',
    '1500.999',
    '100000000'
  ])('should reject invalid salary %s', salary => {

    fillForm();

    component.form.controls.salary.setValue(salary);

    expect(component.form.invalid).toBe(true);

    component.createOffer();
    component.confirmation.confirm();

    expect(
      jobOfferService.createJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should reject titles exceeding the maximum length', () => {

    fillForm();

    component.form.controls.title.setValue(
      'a'.repeat(151)
    );

    expect(component.form.invalid).toBe(true);

  });

  it('should require employment classification', () => {

    fillForm();

    component.form.controls.employmentType.setValue('');

    component.createOffer();
    component.confirmation.confirm();

    expect(component.form.invalid).toBe(true);

    expect(
      jobOfferService.createJobOffer
    ).not.toHaveBeenCalled();

  });

  const textFields = ['title', 'description', 'category', 'location', 'modality', 'availability', 'salaryType'] as const;

  it.each(textFields)('should reject edge whitespace in %s for both forms', field => {
    fillForm();
    component.employerId.set(10);
    selectOffer();
    component.startEdit();

    for (const value of [' Texto', 'Texto ', '   ']) {
      component.form.controls[field].setValue(value);
      component.editForm.controls[field].setValue(value);
      component.createOffer();
      component.confirmation.confirm();
      component.saveEdit();
      component.confirmation.confirm();
      expect(component.form.controls[field].hasError('edgeWhitespace')).toBe(true);
      expect(component.editForm.controls[field].hasError('edgeWhitespace')).toBe(true);
      expect(jobOfferService.createJobOffer).not.toHaveBeenCalled();
      expect(jobOfferService.updateJobOffer).not.toHaveBeenCalled();
    }
  });

  it.each([
    { field: 'description', max: 5000 },
    { field: 'category', max: 100 },
    { field: 'location', max: 100 },
    { field: 'modality', max: 30 },
    { field: 'availability', max: 100 },
    { field: 'salaryType', max: 30 },
    { field: 'title', max: 150 }
  ] as const)('should enforce the length of $field in both forms', ({ field, max }) => {
    fillForm();
    selectOffer();
    component.startEdit();
    for (const form of [component.form, component.editForm]) {
      form.controls[field].setValue('a'.repeat(max + 1));
      expect(form.controls[field].hasError('maxlength')).toBe(true);
      form.controls[field].setValue('a'.repeat(max));
      expect(form.controls[field].valid).toBe(true);
    }
  });

  it.each(['2000-01-01', '2026-02-30', 'invalid-date'])(
    'should reject an invalid or past new deadline %s', deadline => {
      fillForm();
      component.employerId.set(10);
      component.form.controls.deadline.setValue(deadline);
      component.createOffer();
      component.confirmation.confirm();
      expect(component.form.controls.deadline.invalid).toBe(true);
      expect(jobOfferService.createJobOffer).not.toHaveBeenCalled();
    }
  );

  it('should accept the current date as the deadline', () => {
    fillForm();
    component.employerId.set(10);
    component.form.controls.deadline.setValue(localDate());
    component.createOffer();
    component.confirmation.confirm();
    expect(jobOfferService.createJobOffer).toHaveBeenCalledWith(
      expect.objectContaining({ deadline: localDate() })
    );
  });

  it('should accept a numeric salary without invoking trim on it', () => {
    fillForm();
    component.employerId.set(10);
    component.form.controls.salary.setValue(1500.5);
    component.createOffer();
    component.confirmation.confirm();
    expect(jobOfferService.createJobOffer).toHaveBeenCalledWith(
      expect.objectContaining({ salary: 1500.5 })
    );
  });

  it('should omit a null optional salary', () => {
    fillForm();
    component.employerId.set(10);
    component.form.controls.salary.setValue(null);
    component.createOffer();
    component.confirmation.confirm();
    expect(jobOfferService.createJobOffer.mock.calls[0][0]).not.toHaveProperty('salary');
  });

  it('should reject salary type MENSUAL for an informal offer', () => {
    fillForm();
    component.employerId.set(10);
    component.form.controls.employmentType.setValue('INFORMAL');
    component.createOffer();
    component.confirmation.confirm();
    expect(component.form.hasError('informalSalaryType')).toBe(true);
    expect(jobOfferService.createJobOffer).not.toHaveBeenCalled();
  });

  it.each(['POR_HORA', 'POR_DIA', 'POR_SERVICIO'])(
    'should allow informal remuneration %s', salaryType => {
      fillForm();
      component.employerId.set(10);
      component.form.patchValue({ employmentType: 'INFORMAL', salaryType });
      component.createOffer();
      component.confirmation.confirm();
      expect(jobOfferService.createJobOffer).toHaveBeenCalledWith(
        expect.objectContaining({ employmentType: 'INFORMAL', salaryType })
      );
    }
  );

  it('should prevent repeated publication while saving', () => {
    fillForm();
    component.employerId.set(10);
    const response = new Subject<EmployerJobOffer>();
    jobOfferService.createJobOffer.mockReturnValue(response);
    component.createOffer();
    component.confirmation.confirm();
    component.createOffer();
    component.confirmation.confirm();
    expect(jobOfferService.createJobOffer).toHaveBeenCalledTimes(1);
    response.next(offer);
    response.complete();
  });

  it('should display salary validation on the real input and allow a correction', () => {
    fixture.detectChanges();
    component.showForm.set(true);
    fillForm();
    fixture.detectChanges();
    const salary = fixture.nativeElement.querySelector('#salary') as HTMLInputElement;
    salary.value = '123.456';
    salary.dispatchEvent(new Event('input'));
    component.createOffer();
    component.confirmation.confirm();
    fixture.detectChanges();
    expect(salary.inputMode).toBe('decimal');
    expect(salary.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector('#salary-error')?.textContent).toContain('dos decimales');
    expect(jobOfferService.createJobOffer).not.toHaveBeenCalled();

    salary.value = '123.45';
    salary.dispatchEvent(new Event('input'));
    component.createOffer();
    component.confirmation.confirm();
    expect(jobOfferService.createJobOffer).toHaveBeenCalledWith(
      expect.objectContaining({ salary: 123.45 })
    );
  });

  // ==========================================
  // PUBLICACION DE OFERTAS
  // ==========================================

  it('should require an employer profile', () => {

    fillForm();

    component.employerId.set(null);

    component.createOffer();
    component.confirmation.confirm();

    expect(component.formError()).toBe(
      'Completa primero tu perfil de empleador.'
    );

    expect(
      jobOfferService.createJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should create an offer with valid form values', () => {

    fillForm();

    component.employerId.set(10);
    component.showForm.set(true);
    component.offers.set([anotherOffer]);

    component.createOffer();
    component.confirmation.confirm();

    expect(
      jobOfferService.createJobOffer
    ).toHaveBeenCalledWith({
      employerId: 10,
      title: 'Desarrollador Java',
      description: 'Desarrollo de aplicaciones',
      category: 'Tecnologia',
      location: 'Abancay',
      modality: 'PRESENCIAL',
      employmentType: 'FORMAL',
      availability: 'Tiempo completo',
      salary: 1500,
      salaryType: 'MENSUAL',
      deadline: futureDeadline
    });

    expect(component.offers()).toEqual([
      offer,
      anotherOffer
    ]);

    expect(component.form.controls.title.value).toBe('');
    expect(component.showForm()).toBe(false);
    expect(component.saving()).toBe(false);

    expect(component.success()).toBe(
      'La oferta se publicó correctamente.'
    );

  });

  it('should create an informal offer without optional fields', () => {

    fillForm();

    component.employerId.set(10);

    component.form.patchValue({
      employmentType: 'INFORMAL',
      availability: '',
      salary: '',
      salaryType: '',
      deadline: ''
    });

    component.createOffer();
    component.confirmation.confirm();

    expect(
      jobOfferService.createJobOffer
    ).toHaveBeenCalledWith({
      employerId: 10,
      title: 'Desarrollador Java',
      description: 'Desarrollo de aplicaciones',
      category: 'Tecnologia',
      location: 'Abancay',
      modality: 'PRESENCIAL',
      employmentType: 'INFORMAL'
    });

  });

  it('should reject a created offer belonging to another employer', () => {

    fillForm();

    component.employerId.set(10);

    jobOfferService.createJobOffer.mockReturnValue(
      of({ ...offer, employerId: 99 })
    );

    component.createOffer();
    component.confirmation.confirm();

    expect(component.offers()).toEqual([]);

    expect(component.formError()).toContain(
      'asociada a otro perfil'
    );

    expect(component.saving()).toBe(false);

  });

  it('should handle offer creation errors', () => {

    fillForm();

    component.employerId.set(10);

    jobOfferService.createJobOffer.mockReturnValue(
      genericError()
    );

    component.createOffer();
    component.confirmation.confirm();

    expect(component.formError()).not.toBe('');
    expect(component.saving()).toBe(false);

  });

  it('should track the saving state during creation', () => {

    fillForm();

    component.employerId.set(10);

    const response = new Subject<EmployerJobOffer>();

    jobOfferService.createJobOffer.mockReturnValue(
      response
    );

    component.createOffer();
    component.confirmation.confirm();

    expect(component.saving()).toBe(true);

    response.next(offer);
    response.complete();

    expect(component.saving()).toBe(false);

  });

  it('should cancel the creation form', () => {

    component.showForm.set(true);
    component.formError.set('Error');

    component.cancelForm();

    expect(component.showForm()).toBe(false);
    expect(component.formError()).toBe('');

  });

  // ==========================================
  // CLASIFICACION FORMAL E INFORMAL
  // ==========================================

  it.each([
    'FORMAL',
    'INFORMAL'
  ])('should select employment type %s', type => {

    component.setEmploymentType(type);

    expect(component.selectedEmploymentType()).toBe(type);

  });

  it('should clear invalid employment types', () => {

    component.setEmploymentType('INVALIDO');

    expect(component.selectedEmploymentType()).toBe('');

  });

  it('should not update employment type without an offer', () => {

    component.updateEmploymentType();
    component.confirmation.confirm();

    expect(
      jobOfferService.updateEmploymentType
    ).not.toHaveBeenCalled();

  });

  it('should not update an empty employment type', () => {

    selectOffer();

    component.selectedEmploymentType.set('');

    component.updateEmploymentType();
    component.confirmation.confirm();

    expect(
      jobOfferService.updateEmploymentType
    ).not.toHaveBeenCalled();

  });

  it.each([
    'hasApplications',
    'checkingApplications',
    'savingEmploymentType'
  ] as const)(
    'should block classification when %s is true',
    field => {

      selectOffer();

      component.selectedEmploymentType.set('INFORMAL');

      component[field].set(true);

      component.updateEmploymentType();
      component.confirmation.confirm();

      expect(
        jobOfferService.updateEmploymentType
      ).not.toHaveBeenCalled();

    }
  );

  it('should update employment classification', () => {

    selectOffer();

    component.selectedEmploymentType.set('INFORMAL');

    component.updateEmploymentType();
    component.confirmation.confirm();

    expect(
      jobOfferService.updateEmploymentType
    ).toHaveBeenCalledWith(1, 'INFORMAL');

    expect(
      component.selectedOffer()?.employmentType
    ).toBe('INFORMAL');

    expect(
      component.offers()[0].employmentType
    ).toBe('INFORMAL');

    expect(component.offers()[1]).toEqual(anotherOffer);

    expect(component.savingEmploymentType()).toBe(false);

    expect(component.success()).toContain(
      'se actualizó correctamente'
    );

  });

  it('should handle an empty classification response', () => {

    selectOffer();

    component.selectedEmploymentType.set('INFORMAL');

    jobOfferService.updateEmploymentType.mockReturnValue(
      of({ ...offer, employmentType: null })
    );

    component.updateEmploymentType();
    component.confirmation.confirm();

    expect(component.selectedEmploymentType()).toBe('');

  });

  it.each([
    {
      status: 409,
      message: 'porque la oferta ya tiene postulaciones'
    },
    {
      status: 403,
      message: 'No tienes permiso'
    },
    {
      status: 500,
      message: 'No se pudo actualizar'
    }
  ])(
    'should handle classification error $status',
    ({ status, message }) => {

      selectOffer();

      component.selectedEmploymentType.set('INFORMAL');

      jobOfferService.updateEmploymentType.mockReturnValue(
        httpError(status)
      );

      component.updateEmploymentType();
      component.confirmation.confirm();

      expect(component.employmentTypeError()).toContain(
        message
      );

      expect(component.savingEmploymentType()).toBe(false);

    }
  );

  it('should handle generic classification errors', () => {

    selectOffer();

    component.selectedEmploymentType.set('INFORMAL');

    jobOfferService.updateEmploymentType.mockReturnValue(
      genericError()
    );

    component.updateEmploymentType();
    component.confirmation.confirm();

    expect(component.employmentTypeError()).toContain(
      'No se pudo actualizar'
    );

  });

  // ==========================================
  // EDICION DE OFERTAS
  // ==========================================

  it('should not edit without a selected offer', () => {

    component.startEdit();

    expect(component.editing()).toBe(false);

  });

  it('should prevent editing closed offers', () => {

    selectOffer({
      ...offer,
      status: 'CERRADA'
    });

    component.startEdit();

    expect(component.editing()).toBe(false);

  });

  it('should initialize the edit form', () => {

    selectOffer();

    component.startEdit();

    expect(component.editing()).toBe(true);

    expect(component.editForm.getRawValue()).toEqual({
      title: offer.title,
      description: offer.description,
      category: offer.category,
      location: offer.location,
      modality: offer.modality,
      availability: offer.availability,
      salary: '1500',
      salaryType: offer.salaryType,
      deadline: offer.deadline
    });

  });

  it('should initialize editing with null optional fields', () => {

    selectOffer({
      ...offer,
      availability: null,
      salary: null,
      salaryType: null,
      deadline: null
    });

    component.startEdit();

    expect(component.editForm.controls.availability.value).toBe('');
    expect(component.editForm.controls.salary.value).toBe('');
    expect(component.editForm.controls.salaryType.value).toBe('');
    expect(component.editForm.controls.deadline.value).toBe('');

  });

  it('should cancel editing', () => {

    component.editing.set(true);
    component.editError.set('Error');

    component.cancelEdit();

    expect(component.editing()).toBe(false);
    expect(component.editError()).toBe('');

  });

  it('should not save without a selected offer', () => {

    component.saveEdit();
    component.confirmation.confirm();

    expect(
      jobOfferService.updateJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should prevent simultaneous edits', () => {

    selectOffer();

    component.savingEdit.set(true);

    component.saveEdit();
    component.confirmation.confirm();

    expect(
      jobOfferService.updateJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should reject invalid edit forms', () => {

    selectOffer();

    component.startEdit();

    component.editForm.controls.title.setValue('');

    component.saveEdit();
    component.confirmation.confirm();

    expect(component.editForm.controls.title.touched).toBe(true);

    expect(
      jobOfferService.updateJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should save changes to an offer', () => {

    selectOffer();

    component.startEdit();

    component.editForm.controls.title.setValue(
      'Desarrollador Senior'
    );

    const updated = {
      ...offer,
      title: 'Desarrollador Senior'
    };

    jobOfferService.updateJobOffer.mockReturnValue(
      of(updated)
    );

    component.saveEdit();
    component.confirmation.confirm();

    expect(
      jobOfferService.updateJobOffer
    ).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        title: 'Desarrollador Senior',
        salary: 1500
      })
    );

    expect(component.selectedOffer()).toEqual(updated);

    expect(component.offers()).toEqual([
      updated,
      anotherOffer
    ]);

    expect(component.editing()).toBe(false);
    expect(component.savingEdit()).toBe(false);

  });

  it('should omit empty optional edit fields', () => {

    selectOffer();

    component.startEdit();

    component.editForm.patchValue({
      availability: '',
      salary: '',
      salaryType: '',
      deadline: ''
    });

    component.saveEdit();
    component.confirmation.confirm();

    expect(
      jobOfferService.updateJobOffer
    ).toHaveBeenCalledWith(1, {
      title: offer.title,
      description: offer.description,
      category: offer.category,
      location: offer.location,
      modality: offer.modality
    });

  });

  it('should preserve an existing expired deadline when editing other fields', () => {
    selectOffer({ ...offer, deadline: '2000-01-01' });
    component.startEdit();
    component.editForm.controls.title.setValue('Desarrollador Senior');
    component.saveEdit();
    component.confirmation.confirm();
    expect(jobOfferService.updateJobOffer).toHaveBeenCalledWith(1,
      expect.objectContaining({ deadline: '2000-01-01' }));
  });

  it('should reject a changed deadline in the past', () => {
    selectOffer();
    component.startEdit();
    component.editForm.controls.deadline.setValue('2000-01-01');
    component.saveEdit();
    component.confirmation.confirm();
    expect(component.editForm.controls.deadline.hasError('pastDate')).toBe(true);
    expect(jobOfferService.updateJobOffer).not.toHaveBeenCalled();
  });

  it('should reject an incorrect remuneration unit when editing an informal offer', () => {
    selectOffer({ ...offer, employmentType: 'INFORMAL', salaryType: 'POR_DIA' });
    component.startEdit();
    component.editForm.controls.salaryType.setValue('MENSUAL');
    component.saveEdit();
    component.confirmation.confirm();
    expect(component.editForm.hasError('informalSalaryType')).toBe(true);
    expect(jobOfferService.updateJobOffer).not.toHaveBeenCalled();
  });

  it('should handle edit errors', () => {

    selectOffer();

    component.startEdit();

    jobOfferService.updateJobOffer.mockReturnValue(
      genericError()
    );

    component.saveEdit();
    component.confirmation.confirm();

    expect(component.editError()).not.toBe('');
    expect(component.savingEdit()).toBe(false);
    expect(component.editing()).toBe(true);

  });

  // ==========================================
  // CAMBIOS DE ESTADO
  // ==========================================

  it('should not change status without an offer', () => {

    component.changeStatus('ACTIVA');
    component.confirmation.confirm();

    expect(
      jobOfferService.updateStatus
    ).not.toHaveBeenCalled();

  });

  it('should prevent simultaneous status updates', () => {

    selectOffer();

    component.statusBusy.set(true);

    component.changeStatus('PAUSADA');
    component.confirmation.confirm();

    expect(
      jobOfferService.updateStatus
    ).not.toHaveBeenCalled();

  });

  it.each([
    {
      status: 'ACTIVA',
      message: 'La oferta está activa nuevamente.'
    },
    {
      status: 'PAUSADA',
      message: 'La oferta se pausó.'
    },
    {
      status: 'CERRADA',
      message: 'La oferta se cerró correctamente.'
    }
  ] as const)(
    'should change status to $status',
    ({ status, message }) => {

      selectOffer();

      const updated = { ...offer, status };

      jobOfferService.updateStatus.mockReturnValue(
        of(updated)
      );

      component.changeStatus(status);
      component.confirmation.confirm();

      expect(
        jobOfferService.updateStatus
      ).toHaveBeenCalledWith(1, status);

      expect(component.selectedOffer()?.status).toBe(status);
      expect(component.offers()[0].status).toBe(status);
      expect(component.offers()[1]).toEqual(anotherOffer);

      expect(component.success()).toContain(message);
      expect(component.statusBusy()).toBe(false);

    }
  );

  it('should stop editing when an offer is closed', () => {

    selectOffer();

    component.editing.set(true);

    jobOfferService.updateStatus.mockReturnValue(
      of({ ...offer, status: 'CERRADA' })
    );

    component.changeStatus('CERRADA');
    component.confirmation.confirm();

    expect(component.editing()).toBe(false);

  });

  it('should handle status update errors', () => {

    selectOffer();

    jobOfferService.updateStatus.mockReturnValue(
      genericError()
    );

    component.changeStatus('PAUSADA');
    component.confirmation.confirm();

    expect(component.statusError()).not.toBe('');
    expect(component.statusBusy()).toBe(false);

  });

  // ==========================================
  // ELIMINACION
  // ==========================================

  it('should not delete without a selected offer', () => {

    component.deleteOffer();

    expect(
      jobOfferService.deleteJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should prevent simultaneous deletion', () => {

    selectOffer();

    component.deleting.set(true);

    component.deleteOffer();

    expect(
      jobOfferService.deleteJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should prevent deleting offers with applications', () => {

    selectOffer();

    component.hasApplications.set(true);

    component.deleteOffer();

    expect(
      jobOfferService.deleteJobOffer
    ).not.toHaveBeenCalled();

  });

  it('should delete an offer and navigate to the list', () => {

    selectOffer();

    component.deleteOffer();

    expect(
      jobOfferService.deleteJobOffer
    ).toHaveBeenCalledWith(1);

    expect(
      TestBed.inject(Router).navigate
    ).toHaveBeenCalledWith([
      '/employer/job-offers'
    ]);

  });

  it('should handle deletion errors', () => {

    selectOffer();

    component.confirmingDelete.set(true);

    jobOfferService.deleteJobOffer.mockReturnValue(
      genericError()
    );

    component.deleteOffer();

    expect(component.deleteError()).not.toBe('');
    expect(component.confirmingDelete()).toBe(false);
    expect(component.deleting()).toBe(false);

  });

  // ==========================================
  // FORMATEO DE DATOS
  // ==========================================

  it('should format a missing salary', () => {

    expect(
      component.formatSalary(null, null)
    ).toBe('A convenir');

  });

  it('should format salary without payment type', () => {

    const expected = new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      maximumFractionDigits: 2
    }).format(1500);

    expect(
      component.formatSalary(1500, null)
    ).toBe(expected);

  });

  it('should format salary with payment type', () => {

    expect(
      component.formatSalary(1500, 'MENSUAL')
    ).toContain('Mensual');

  });

  it('should format labels', () => {

    expect(
      component.formatLabel('TIEMPO_COMPLETO')
    ).toBe('Tiempo Completo');

  });

  it('should format missing labels', () => {

    expect(
      component.formatLabel(null)
    ).toBe('No especificada');

  });

  it('should format formal employment', () => {

    expect(
      component.formatEmploymentType('FORMAL')
    ).toBe('Formal');

  });

  it('should format informal employment', () => {

    expect(
      component.formatEmploymentType('INFORMAL')
    ).toBe('Informal');

  });

  it('should format unclassified employment', () => {

    expect(
      component.formatEmploymentType(null)
    ).toBe('Pendiente de clasificación');

  });

  it('should format missing deadlines', () => {

    expect(
      component.formatDate(null)
    ).toBe('Sin fecha límite');

  });

  it('should handle invalid dates', () => {

    expect(
      component.formatDate('invalid-date')
    ).toBe('Fecha no disponible');

  });

  it('should format valid dates', () => {

    const expected = new Intl.DateTimeFormat('es-PE', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(new Date('2027-01-15T00:00:00'));

    expect(
      component.formatDate('2027-01-15')
    ).toBe(expected);

  });


  it('should wait for confirmation before publishing from the real HTML form', () => {
    fixture.detectChanges();
    component.showForm.set(true);
    fillForm();
    fixture.detectChanges();
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(jobOfferService.createJobOffer).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.action-card h2')?.textContent)
      .toContain('¿Publicar oferta laboral?');
    fixture.nativeElement.querySelector('.action-cancel').click();
    fixture.detectChanges();
    expect(component.showForm()).toBe(true);
    expect(component.form.controls.title.value).toBe('Desarrollador Java');
    expect(jobOfferService.createJobOffer).not.toHaveBeenCalled();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.action-confirm').click();
    fixture.detectChanges();
    expect(jobOfferService.createJobOffer).toHaveBeenCalledTimes(1);
    expect(component.showForm()).toBe(false);
  });

  it('should not display a confirmation for invalid offer data', () => {
    component.createOffer();
    expect(component.form.invalid).toBe(true);
    expect(component.confirmation.prompt()).toBeNull();
    expect(jobOfferService.createJobOffer).not.toHaveBeenCalled();
  });

  it('should not update an offer, employment type or status before confirmation', () => {
    selectOffer();
    component.startEdit();
    component.saveEdit();
    expect(component.confirmation.prompt()?.confirmLabel).toBe('Guardar cambios');
    expect(jobOfferService.updateJobOffer).not.toHaveBeenCalled();
    component.confirmation.cancel();
    component.selectedEmploymentType.set('INFORMAL');
    component.updateEmploymentType();
    expect(component.confirmation.prompt()?.confirmLabel).toBe('Cambiar tipo');
    expect(jobOfferService.updateEmploymentType).not.toHaveBeenCalled();
    component.confirmation.cancel();
    component.changeStatus('CERRADA');
    expect(component.confirmation.prompt()?.danger).toBe(true);
    expect(jobOfferService.updateStatus).not.toHaveBeenCalled();
    component.confirmation.cancel();
    expect(component.selectedOffer()?.status).toBe('ACTIVA');
  });

});