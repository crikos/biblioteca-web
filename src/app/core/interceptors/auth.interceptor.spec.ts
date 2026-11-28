import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { environment } from '../../../environment/environment';

describe('Sesiones HTTP', () => {
  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem('token', 'token-de-prueba');
    sessionStorage.setItem('login', 'ana');
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), provideRouter([])
    ] });
  });
  afterEach(() => { TestBed.inject(HttpTestingController).verify(); sessionStorage.clear(); });
  it('envía el token solamente a la API del sistema', () => {
    const http = TestBed.inject(HttpClient);
    const pruebas = TestBed.inject(HttpTestingController);
    http.get(environment.apiUrl + '/api/autores').subscribe();
    const propia = pruebas.expectOne(environment.apiUrl + '/api/autores');
    expect(propia.request.headers.get('Authorization')).toBe('Bearer token-de-prueba');
    propia.flush([]);
    http.get('https://ejemplo.invalid/datos').subscribe();
    const externa = pruebas.expectOne('https://ejemplo.invalid/datos');
    expect(externa.request.headers.has('Authorization')).toBeFalse();
    externa.flush({});
  });
  it('limpia una sesión revocada o vencida al recibir 401', () => {
    const evento = jasmine.createSpy('sesion-cerrada');
    window.addEventListener('sesion-cerrada', evento);
    try {
      TestBed.inject(HttpClient).get(environment.apiUrl + '/api/autores').subscribe({ error: () => {} });
      TestBed.inject(HttpTestingController).expectOne(environment.apiUrl + '/api/autores')
        .flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(sessionStorage.getItem('token')).toBeNull();
      expect(sessionStorage.getItem('login')).toBeNull();
      expect(evento).toHaveBeenCalledTimes(1);
    } finally { window.removeEventListener('sesion-cerrada', evento); }
  });
  it('conserva la sesión cuando solo falta un permiso', () => {
    TestBed.inject(HttpClient).get(environment.apiUrl + '/api/autores').subscribe({ error: () => {} });
    TestBed.inject(HttpTestingController).expectOne(environment.apiUrl + '/api/autores')
      .flush({}, { status: 403, statusText: 'Forbidden' });
    expect(sessionStorage.getItem('token')).toBe('token-de-prueba');
  });
});
