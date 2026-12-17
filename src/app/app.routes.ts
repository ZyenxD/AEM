import type { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'devices' },
  {
    path: 'devices',
    loadComponent: () => import('./devices/devices.component').then((m) => m.DevicesComponent),
  },
  {
    path: 'devices/new',
    loadComponent: () =>
      import('./create-device/create-device.component').then((m) => m.CreateDeviceComponent),
  },
  {
    path: 'devices/:name/edit',
    loadComponent: () =>
      import('./edit-device/edit-device.component').then((m) => m.EditDeviceComponent),
  },
  {
    path: 'setup',
    loadComponent: () => import('./setup/setup.component').then((m) => m.SetupComponent),
  },
];
