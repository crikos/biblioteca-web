import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { environment } from '../../../environment/environment';

export const authGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const http = inject(HttpClient);
  if (!sessionStorage.getItem('token') || !sessionStorage.getItem('login')) {
    return router.createUrlTree(['/']);
  }
  return http.get<{ permisos: string[] }>(environment.apiUrl + '/api/auth/sesion').pipe(
    map(sesion => sesion.permisos.includes('/' + route.routeConfig?.path)
      ? true : router.createUrlTree(['/'])),
    catchError(() => of(router.createUrlTree(['/'])))
  );
};
