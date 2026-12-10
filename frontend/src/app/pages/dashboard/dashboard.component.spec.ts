import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardComponent } from './dashboard.component';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { en_US, provideNzI18n } from 'ng-zorro-antd/i18n';
import { provideNzNativeDateAdapter } from 'ng-zorro-antd/core/time';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { IconDefinition } from '@ant-design/icons-angular';
import * as AllIcons from '@ant-design/icons-angular/icons';
import { NzMessageService } from 'ng-zorro-antd/message';
import { AuthService } from '../../services/auth.service';
import { LocationService } from '../../services/location.service';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { CreateLocationRequest, LocationItem } from '../../models/location.model';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let lastCreatedPayload: CreateLocationRequest | null = null;

  const mockLocations: LocationItem[] = [
    {
      id: 1,
      title: 'Bagan Temples',
      city: 'Bagan',
      country: 'Myanmar',
      category: 'HISTORICAL',
      startDate: '2026-12-10',
      endDate: '2026-12-14',
      totalDays: 5,
      createdAt: '2026-01-01T00:00:00Z'
    },
    {
      id: 2,
      title: 'Eiffel Tower',
      city: 'Paris',
      country: 'France',
      category: 'CULTURE',
      createdAt: '2026-01-02T00:00:00Z'
    }
  ];

  const authServiceStub = {
    currentUser: signal({ id: 1, email: 'traveler@example.com', fullName: 'Alice Traveler', role: 'ROLE_USER' }),
    isAuthenticated: signal(true),
    logout: () => of(undefined)
  };

  const locationServiceStub = {
    locations: signal<LocationItem[]>(mockLocations),
    stats: signal({ totalLocations: 2, totalCountries: 2 }),
    isLoading: signal<boolean>(false),
    loadLocations: () => of(mockLocations),
    loadStats: () => of({ totalLocations: 2, totalCountries: 2 }),
    createLocation: (payload: CreateLocationRequest) => {
      lastCreatedPayload = payload;
      return of(mockLocations[0]);
    },
    updateLocation: () => of(mockLocations[0]),
    deleteLocation: () => of(undefined)
  };

  const antDesignIcons: IconDefinition[] = Object.values(AllIcons) as IconDefinition[];

  beforeEach(async () => {
    lastCreatedPayload = null;
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideAnimationsAsync(),
        provideNzI18n(en_US),
        provideNzNativeDateAdapter(),
        provideNzIcons(antDesignIcons),
        NzMessageService,
        { provide: AuthService, useValue: authServiceStub },
        { provide: LocationService, useValue: locationServiceStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create dashboard component', () => {
    expect(component).toBeTruthy();
  });

  it('should filter locations by search query reactively', () => {
    component.searchQuery.set('bagan');
    const filtered = component.filteredLocations();
    expect(filtered.length).toBe(1);
    expect(filtered[0].title).toBe('Bagan Temples');
  });

  it('should filter locations by category reactively', () => {
    component.selectedCategory.set('CULTURE');
    const filtered = component.filteredLocations();
    expect(filtered.length).toBe(1);
    expect(filtered[0].title).toBe('Eiffel Tower');
  });

  it('should open and close centered create modal with totalDays hidden initially', () => {
    component.openCreateModal();
    fixture.detectChanges();

    expect(component.isModalVisible()).toBe(true);
    expect(component.editingLocationId()).toBeNull();
    expect(component.calculatedTotalDays()).toBeNull();
    expect(component.locationForm.get('totalDays')?.disabled).toBe(true);

    component.closeModal();
    expect(component.isModalVisible()).toBe(false);
  });

  it('should keep totalDays hidden when only startDate is selected', () => {
    component.openCreateModal();
    component.locationForm.patchValue({
      startDate: new Date(2026, 11, 10)
    });

    expect(component.calculatedTotalDays()).toBeNull();
    expect(component.locationForm.get('totalDays')?.value).toBe('');
  });

  it('should calculate inclusive totalDays automatically when both dates are selected and updated', () => {
    component.openCreateModal();
    component.locationForm.patchValue({
      startDate: new Date(2026, 11, 10), // 10 Dec 2026
      endDate: new Date(2026, 11, 14) // 14 Dec 2026
    });

    expect(component.calculatedTotalDays()).toBe(5);
    expect(component.locationForm.get('totalDays')?.value).toBe('5 days');

    // Change startDate to same day -> recalculates to 1 day
    component.locationForm.patchValue({
      startDate: new Date(2026, 11, 14)
    });

    expect(component.calculatedTotalDays()).toBe(1);
    expect(component.locationForm.get('totalDays')?.value).toBe('1 day');
  });

  it('should reject endDate earlier than startDate and hide totalDays', () => {
    component.openCreateModal();
    component.locationForm.patchValue({
      title: 'Test Trip',
      city: 'Tokyo',
      country: 'Japan',
      category: 'CITY_LIFE',
      startDate: new Date(2026, 11, 14),
      endDate: new Date(2026, 11, 10)
    });

    expect(component.locationForm.hasError('dateRangeInvalid')).toBe(true);
    expect(component.locationForm.invalid).toBe(true);
    expect(component.calculatedTotalDays()).toBeNull();
  });

  it('should open edit modal with existing location dates and calculated totalDays', () => {
    component.openEditModal(mockLocations[0]);
    expect(component.isModalVisible()).toBe(true);
    expect(component.editingLocationId()).toBe(1);
    expect(component.locationForm.value.title).toBe('Bagan Temples');
    expect(component.calculatedTotalDays()).toBe(5);
    expect(component.locationForm.get('totalDays')?.value).toBe('5 days');
  });

  it('should format local dates as YYYY-MM-DD without timezone shift on submit', () => {
    component.openCreateModal();
    component.locationForm.patchValue({
      title: 'Inle Lake',
      city: 'Nyaungshwe',
      country: 'Myanmar',
      category: 'NATURE',
      startDate: new Date(2026, 11, 10),
      endDate: new Date(2026, 11, 14)
    });

    component.submitLocation();

    expect(lastCreatedPayload).not.toBeNull();
    expect(lastCreatedPayload?.startDate).toBe('2026-12-10');
    expect(lastCreatedPayload?.endDate).toBe('2026-12-14');
  });
});
