
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export interface Devolucion {
  codd: number;
  fecha: string;
  estado: number;
  login: string;
  codp: number;
}

export interface RegistroDevolucion {
  codp: number;
  ejemplares: number[];
}

@Injectable({
  providedIn: 'root'
})
export class DevolucionService {

  private url = `${environment.apiUrl}/api/devoluciones`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Devolucion[]> {
    return this.http.get<Devolucion[]>(this.url);
  }

  listarDetalle(codd: number): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.url}/${codd}/detalle`
    );
  }

  registrar(datos: RegistroDevolucion): Observable<number> {
    return this.http.post<number>(this.url, datos);
  }

  anular(codd: number): Observable<boolean> {
    return this.http.put<boolean>(
      `${this.url}/${codd}/anular`,
       {}
       );
 }

}
