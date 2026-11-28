
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environment/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const router = inject(Router);

  const token = sessionStorage.getItem('token');
  const rolActivo = sessionStorage.getItem('rolActivo');

  const esApi = req.url.startsWith(
    environment.apiUrl + '/api/'
  );

  let request = req;

  if (token && esApi) {

    const headers: Record<string, string> = {
      Authorization: 'Bearer ' + token
    };

    if (rolActivo && /^[1-9]\d*$/.test(rolActivo)) {
      headers['X-Rol-Activo'] = rolActivo;
    }

    request = req.clone({
      setHeaders: headers
    });
  }

  return next(request).pipe(
    catchError(error => {

      if (
        error.status === 401 &&
        token &&
        esApi &&
        !req.url.endsWith('/api/auth/login')
      ) {

        for (const clave of [
          'usuario',
          'login',
          'token',
          'lugar',
          'rolActivo'
        ]) {
          sessionStorage.removeItem(clave);
        }

        window.dispatchEvent(
          new Event('sesion-cerrada')
        );

        void router.navigateByUrl('/');
      }

      return throwError(() => error);
    })
  );
};
