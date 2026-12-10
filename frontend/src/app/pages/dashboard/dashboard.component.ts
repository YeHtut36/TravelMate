import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, DatePipe } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { LocationService } from '../../services/location.service';
import {
  CATEGORY_METADATA,
  CategoryMeta,
  CreateLocationRequest,
  LocationCategory,
  LocationItem,
  UpdateLocationRequest
} from '../../models/location.model';

import { NzCardModule } from 'ng-zorro-antd/card';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzMessageService } from 'ng-zorro-antd/message';

const MS_PER_DAY = 86_400_000;

function toUtcDayTimestamp(value: Date | string | null | undefined): number | null {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : parseLocalDate(value);
  if (!date || Number.isNaN(date.getTime())) {
    return null;
  }
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseLocalDate(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatLocalDate(value: Date | string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : parseLocalDate(value);
  if (!date || Number.isNaN(date.getTime())) {
    return null;
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function calculateInclusiveDays(
  startValue: Date | string | null | undefined,
  endValue: Date | string | null | undefined
): number | null {
  const startUtc = toUtcDayTimestamp(startValue);
  const endUtc = toUtcDayTimestamp(endValue);
  if (startUtc === null || endUtc === null || endUtc < startUtc) {
    return null;
  }
  return Math.floor((endUtc - startUtc) / MS_PER_DAY) + 1;
}

function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
  const startValue = group.get('startDate')?.value;
  const endValue = group.get('endDate')?.value;
  if (!startValue || !endValue) {
    return null;
  }
  const startUtc = toUtcDayTimestamp(startValue);
  const endUtc = toUtcDayTimestamp(endValue);
  if (startUtc === null || endUtc === null) {
    return null;
  }
  return endUtc < startUtc ? { dateRangeInvalid: true } : null;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    ReactiveFormsModule,
    NzCardModule,
    NzGridModule,
    NzButtonModule,
    NzAvatarModule,
    NzTagModule,
    NzIconModule,
    NzInputModule,
    NzSelectModule,
    NzDatePickerModule,
    NzModalModule,
    NzFormModule,
    NzPopconfirmModule,
    NzEmptyModule,
    NzSpinModule,
    NzTableModule,
    NzTooltipModule,
    NzAlertModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly locationService = inject(LocationService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly categoryMeta = CATEGORY_METADATA;
  readonly categories: LocationCategory[] = [
    'HISTORICAL',
    'NATURE',
    'BEACH',
    'CITY_LIFE',
    'FOOD_DINING',
    'ADVENTURE',
    'CULTURE',
    'OTHER'
  ];

  // UI state signals
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<string>('ALL');
  readonly viewMode = signal<'grid' | 'table'>('grid');
  readonly isModalVisible = signal<boolean>(false);
  readonly editingLocationId = signal<number | null>(null);
  readonly isSubmitting = signal<boolean>(false);
  readonly calculatedTotalDays = signal<number | null>(null);

  // Form for Add/Edit with cross-field date validation and read-only Total Days control
  locationForm: FormGroup = this.fb.group(
    {
      title: ['', [Validators.required, Validators.maxLength(120)]],
      city: ['', [Validators.required, Validators.maxLength(100)]],
      country: ['', [Validators.required, Validators.maxLength(100)]],
      category: ['HISTORICAL' as LocationCategory, [Validators.required]],
      latitude: [null, [Validators.min(-90), Validators.max(90)]],
      longitude: [null, [Validators.min(-180), Validators.max(180)]],
      description: ['', [Validators.maxLength(2000)]],
      startDate: [null],
      endDate: [null],
      totalDays: [{ value: '', disabled: true }]
    },
    { validators: dateRangeValidator }
  );

  // Filtered locations derived reactively
  readonly filteredLocations = computed(() => {
    const list = this.locationService.locations();
    const query = this.searchQuery().toLowerCase().trim();
    const category = this.selectedCategory();

    return list.filter((item) => {
      const matchesCategory = category === 'ALL' || item.category === category;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.city.toLowerCase().includes(query) ||
        item.country.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query));

      return matchesCategory && matchesQuery;
    });
  });

  readonly disabledStartDate = (current: Date): boolean => {
    const endValue = this.locationForm?.get('endDate')?.value;
    const endUtc = toUtcDayTimestamp(endValue);
    const currentUtc = toUtcDayTimestamp(current);
    return endUtc !== null && currentUtc !== null && currentUtc > endUtc;
  };

  readonly disabledEndDate = (current: Date): boolean => {
    const startValue = this.locationForm?.get('startDate')?.value;
    const startUtc = toUtcDayTimestamp(startValue);
    const currentUtc = toUtcDayTimestamp(current);
    return startUtc !== null && currentUtc !== null && currentUtc < startUtc;
  };

  constructor() {
    this.locationForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.syncTotalDays());
  }

  ngOnInit(): void {
    this.locationService.loadLocations().subscribe();
    this.locationService.loadStats().subscribe();
  }

  onSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  setCategoryFilter(category: string): void {
    this.selectedCategory.set(category);
  }

  setViewMode(mode: 'grid' | 'table'): void {
    this.viewMode.set(mode);
  }

  openCreateModal(): void {
    this.editingLocationId.set(null);
    this.locationForm.reset({
      title: '',
      city: '',
      country: '',
      category: 'HISTORICAL',
      latitude: null,
      longitude: null,
      description: '',
      startDate: null,
      endDate: null,
      totalDays: ''
    });
    this.syncTotalDays();
    this.isModalVisible.set(true);
  }

  openEditModal(location: LocationItem): void {
    this.editingLocationId.set(location.id);
    this.locationForm.patchValue({
      title: location.title,
      city: location.city,
      country: location.country,
      category: location.category,
      latitude: location.latitude,
      longitude: location.longitude,
      description: location.description || '',
      startDate: parseLocalDate(location.startDate),
      endDate: parseLocalDate(location.endDate)
    });
    this.syncTotalDays();
    this.isModalVisible.set(true);
  }

  closeModal(): void {
    this.isModalVisible.set(false);
    this.locationForm.reset({
      title: '',
      city: '',
      country: '',
      category: 'HISTORICAL',
      latitude: null,
      longitude: null,
      description: '',
      startDate: null,
      endDate: null,
      totalDays: ''
    });
    this.syncTotalDays();
  }

  submitLocation(): void {
    if (this.locationForm.invalid) {
      Object.values(this.locationForm.controls).forEach((ctrl) => {
        if (ctrl.invalid) {
          ctrl.markAsDirty();
          ctrl.updateValueAndValidity({ onlySelf: true });
        }
      });
      return;
    }

    this.isSubmitting.set(true);
    const formVal = this.locationForm.getRawValue();

    const payload: CreateLocationRequest | UpdateLocationRequest = {
      title: formVal.title,
      city: formVal.city,
      country: formVal.country,
      category: formVal.category,
      latitude: formVal.latitude !== null && formVal.latitude !== '' ? Number(formVal.latitude) : null,
      longitude: formVal.longitude !== null && formVal.longitude !== '' ? Number(formVal.longitude) : null,
      description: formVal.description || null,
      startDate: formatLocalDate(formVal.startDate),
      endDate: formatLocalDate(formVal.endDate)
    };

    const id = this.editingLocationId();
    if (id) {
      this.locationService.updateLocation(id, payload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.message.success('Destination updated successfully!');
          this.closeModal();
        },
        error: () => {
          this.isSubmitting.set(false);
          this.message.error('Failed to update destination. Please try again.');
        }
      });
    } else {
      this.locationService.createLocation(payload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.message.success('Destination added successfully!');
          this.closeModal();
        },
        error: () => {
          this.isSubmitting.set(false);
          this.message.error('Failed to save destination. Please try again.');
        }
      });
    }
  }

  deleteLocation(id: number): void {
    this.locationService.deleteLocation(id).subscribe({
      next: () => {
        this.message.success('Destination removed');
      },
      error: () => {
        this.message.error('Failed to delete destination');
      }
    });
  }

  getMeta(category: LocationCategory): CategoryMeta {
    return this.categoryMeta[category] || this.categoryMeta.OTHER;
  }

  getLocationTotalDays(location: LocationItem): number | null {
    if (location.totalDays !== undefined && location.totalDays !== null) {
      return location.totalDays;
    }
    return calculateInclusiveDays(location.startDate, location.endDate);
  }

  formatDaysLabel(days: number): string {
    return days === 1 ? '1 day' : `${days} days`;
  }

  onLogout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/login']);
      }
    });
  }

  private syncTotalDays(): void {
    const startValue = this.locationForm.get('startDate')?.value;
    const endValue = this.locationForm.get('endDate')?.value;
    const days = calculateInclusiveDays(startValue, endValue);

    this.calculatedTotalDays.set(days);
    this.locationForm
      .get('totalDays')
      ?.setValue(days !== null ? this.formatDaysLabel(days) : '', { emitEvent: false });
  }
}
