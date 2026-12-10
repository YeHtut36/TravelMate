import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { en_US, provideNzI18n } from 'ng-zorro-antd/i18n';
import { provideNzNativeDateAdapter } from 'ng-zorro-antd/core/time';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import {
  ApartmentOutline,
  AppstoreOutline,
  BankOutline,
  BarsOutline,
  CalendarOutline,
  CameraOutline,
  CheckOutline,
  ClockCircleOutline,
  CloseCircleOutline,
  CloseOutline,
  CoffeeOutline,
  CompassOutline,
  DeleteOutline,
  EditOutline,
  EnvironmentOutline,
  FileTextOutline,
  GlobalOutline,
  LockOutline,
  LogoutOutline,
  MailOutline,
  PlusOutline,
  SearchOutline,
  TagOutline,
  ThunderboltOutline,
  UserOutline
} from '@ant-design/icons-angular/icons';
import { registerLocaleData } from '@angular/common';
import en from '@angular/common/locales/en';

registerLocaleData(en);

const icons = [
  UserOutline,
  CompassOutline,
  SearchOutline,
  CloseCircleOutline,
  CloseOutline,
  AppstoreOutline,
  BarsOutline,
  EnvironmentOutline,
  CalendarOutline,
  ClockCircleOutline,
  EditOutline,
  DeleteOutline,
  PlusOutline,
  CheckOutline,
  BankOutline,
  CameraOutline,
  ThunderboltOutline,
  CoffeeOutline,
  ApartmentOutline,
  FileTextOutline,
  TagOutline,
  GlobalOutline,
  LogoutOutline,
  MailOutline,
  LockOutline
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withFetch()),
    provideAnimationsAsync(),
    provideNzI18n(en_US),
    provideNzNativeDateAdapter(),
    provideNzIcons(icons)
  ]
};
