import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from './app';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let component: App;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    vi.useFakeTimers();

    fixture = TestBed.createComponent(App);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('should create the app', () => {
    expect(component).toBeTruthy();
  });

  it('should start with loading enabled', () => {
    expect(component.isLoading()).toBe(true);
  });

  it('should display the JOBI startup loader', () => {
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const loader = element.querySelector('.startup-loader');

    expect(loader).not.toBeNull();
    expect(loader?.getAttribute('role')).toBe('status');
    expect(loader?.getAttribute('aria-label')).toBe('Cargando JOBI');
    expect(loader?.textContent).toContain('JOBI');
    expect(loader?.textContent).toContain('Cargando...');
  });

  it('should render the router outlet', () => {
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('router-outlet')).not.toBeNull();
  });

  it('should keep loading before the minimum time elapses', () => {
    component.ngOnInit();

    vi.advanceTimersByTime(1999);

    expect(component.isLoading()).toBe(true);
  });

  it('should keep loading when the route is ready but time has not elapsed', () => {
    component.ngOnInit();

    component.onRouteActivated();

    expect(component.isLoading()).toBe(true);
  });

  it('should keep loading when time has elapsed but the route is not ready', () => {
    component.ngOnInit();

    vi.advanceTimersByTime(2000);

    expect(component.isLoading()).toBe(true);
  });

  it('should hide the loader when the route is ready before the minimum time', () => {
    component.ngOnInit();

    component.onRouteActivated();

    vi.advanceTimersByTime(2000);

    expect(component.isLoading()).toBe(false);
  });

  it('should hide the loader when the route becomes ready after the minimum time', () => {
    component.ngOnInit();

    vi.advanceTimersByTime(2000);

    expect(component.isLoading()).toBe(true);

    component.onRouteActivated();

    expect(component.isLoading()).toBe(false);
  });

  it('should hide the loader exactly after two seconds when the route is ready', () => {
    component.ngOnInit();

    component.onRouteActivated();

    vi.advanceTimersByTime(1999);

    expect(component.isLoading()).toBe(true);

    vi.advanceTimersByTime(1);

    expect(component.isLoading()).toBe(false);
  });

  it('should remove the startup loader from the DOM when loading finishes', () => {
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.startup-loader')).not.toBeNull();

    component.onRouteActivated();

    vi.advanceTimersByTime(2000);

    fixture.detectChanges();

    expect(element.querySelector('.startup-loader')).toBeNull();
    expect(element.querySelector('router-outlet')).not.toBeNull();
  });

  it('should remain loaded after repeated route activations', () => {
    component.ngOnInit();

    vi.advanceTimersByTime(2000);

    component.onRouteActivated();
    component.onRouteActivated();

    expect(component.isLoading()).toBe(false);
  });
});