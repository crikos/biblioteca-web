
import { Routes } from '@angular/router';
import { Home } from './features/home/home';
import { MainLayout } from './layout/main-layout/main-layout';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [     
      {
  path: '',
  component: Home
},
      {
        path: 'per',
        loadComponent: () =>
          import('./features/personal/personal').then(m => m.Personal),
        canActivate: [authGuard]
      },
      {
        path: 'roles',
        loadComponent: () =>
          import('./features/roles/roles').then(m => m.Roles),
        canActivate: [authGuard]
      },
      {
        path: 'men',
        loadComponent: () =>
          import('./features/menus/menus').then(m => m.Menus),
        canActivate: [authGuard]
      },
      {
        path: 'areas',
        loadComponent: () =>
          import('./features/areas/areas').then(m => m.Areas),
        canActivate: [authGuard]
      },
      {
        path: 'editoriales',
        loadComponent: () =>
          import('./features/editoriales/editoriales').then(m => m.Editoriales),
        canActivate: [authGuard]
      },
      {
        path: 'tipos',
        loadComponent: () =>
          import('./features/tipos/tipos').then(m => m.Tipos),
        canActivate: [authGuard]
      },
      {
        path: 'autores',
        loadComponent: () =>
          import('./features/autores/autores').then(m => m.Autores),
        canActivate: [authGuard]
      },
      {
        path: 'textos',
        loadComponent: () =>
          import('./features/textos/textos').then(m => m.Textos),
        canActivate: [authGuard]
      },
      {
        path: 'ejemplares',
        loadComponent: () =>
          import('./features/ejemplares/ejemplares').then(m => m.Ejemplares),
        canActivate: [authGuard]
      },
      {
        path: 'prestamos',
        loadComponent: () =>
          import('./features/prestamos/prestamos').then(m => m.Prestamos),
        canActivate: [authGuard]
      },
      {
      path: 'devoluciones',
      loadComponent: () =>
        import('./features/devoluciones/devoluciones')
          .then(m => m.Devoluciones),
      canActivate: [authGuard]
      },

      {
        path: 'anulaciones',
        loadComponent: () =>
          import('./features/anulaciones/anulaciones')
            .then(m => m.Anulaciones),
        canActivate: [authGuard]
      },
      {
        path: 'asignar-procesos',
        loadComponent: () =>
          import('./features/asignar-procesos/asignar-procesos')
            .then(m => m.AsignarProcesos),
        canActivate: [authGuard]
      },
      {
        path: 'asignar-menus',
        loadComponent: () =>
          import('./features/asignar-menus/asignar-menus')
            .then(m => m.AsignarMenus),
        canActivate: [authGuard]
      },
      {
        path: 'asignar-roles',
        loadComponent: () =>
          import('./features/asignar-roles/asignar-roles')
            .then(m => m.AsignarRoles),
        canActivate: [authGuard]
      },
      {
        path: 'busqueda-digital',
        loadComponent: () =>
          import('./features/busqueda-digital/busqueda-digital')
            .then(m => m.BusquedaDigital),
        canActivate: [authGuard]
      }

    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
