import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkerLayout } from './worker-layout';

describe('TrabajadorLayout', () => {
  let component: WorkerLayout;
  let fixture: ComponentFixture<WorkerLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkerLayout],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WorkerLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

