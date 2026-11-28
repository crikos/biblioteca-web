import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { authGuard } from './auth.guard';
import { environment } from '../../../environment/environment';

describe('Autorización de rutas', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
  });
  afterEach(() => { TestBed.inject(HttpTestingController).verify(); sessionStorage.clear(); });
  const ruta = { routeConfig: { path: 'autores' } } as ActivatedRouteSnapshot;
  it('rechaza una ruta sin sesión', () => {
    const resultado = TestBed.runInInjectionContext(() => authGuard(ruta, {} as RouterStateSnapshot));
    expect(resultado instanceof UrlTree).toBeTrue();
  });
  for (const permitido of [true, false]) {
    it(permitido ? 'permite las rutas autorizadas por el servidor' : 'rechaza una ruta sin el permiso correspondiente', async () => {
      sessionStorage.setItem('token', 'token-de-prueba'); sessionStorage.setItem('login', 'ana');
      const resultado = TestBed.runInInjectionContext(() => authGuard(ruta, {} as RouterStateSnapshot)) as Observable<boolean | UrlTree>;
      const promesa = firstValueFrom(resultado);
      TestBed.inject(HttpTestingController).expectOne(environment.apiUrl + '/api/auth/sesion')
        .flush({ permisos: permitido ? ['/autores'] : ['/per'] });
      const respuesta = await promesa;
      expect(permitido ? respuesta === true : respuesta instanceof UrlTree).toBeTrue();
    });
  }
  it('rechaza el acceso si no se puede validar la sesión', async () => {
    sessionStorage.setItem('token', 'token-de-prueba'); sessionStorage.setItem('login', 'ana');
    const resultado = TestBed.runInInjectionContext(() => authGuard(ruta, {} as RouterStateSnapshot)) as Observable<boolean | UrlTree>;
    const promesa = firstValueFrom(resultado);
    TestBed.inject(HttpTestingController).expectOne(environment.apiUrl + '/api/auth/sesion')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect((await promesa) instanceof UrlTree).toBeTrue();
  });
});
