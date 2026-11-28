
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environment/environment';

export interface Prestamo {
  codp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  estado: number;
  ci: number;
  login: string;
}

export interface DetallePrestamo {
  codp: number;
  codinv: number;
  estado: number;
}

export interface RegistroPrestamo {
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  ci: number;
  ejemplares: number[];
}

@Injectable({
  providedIn: 'root'
})
export class PrestamoService {

  private url = `${environment.apiUrl}/api/prestamos`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Prestamo[]> {
    return this.http.get<Prestamo[]>(this.url);
  }

  obtener(codp: number): Observable<Prestamo> {
    return this.http.get<Prestamo>(
      `${this.url}/${codp}`
    );
  }

  listarDetalle(codp: number): Observable<DetallePrestamo[]> {
    return this.http.get<DetallePrestamo[]>(
      `${this.url}/${codp}/detalle`
    );
  }

  registrar(datos: RegistroPrestamo): Observable<Prestamo> {
    return this.http.post<Prestamo>(
      this.url,
      datos
    );
  }

  darBaja(codp: number): Observable<boolean> {
    return this.http.put<boolean>(
      `${this.url}/${codp}/baja`,
      {}
    );
  }

listarEstudiantes(): Observable<any[]> {
  return this.http.get<any[]>(
    `${this.url}/estudiantes`
  );
}

}
