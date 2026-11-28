
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';


export interface Ejemplar {
  codinv: number;
  disponible: number;
  estado: number;
  codt: number;
  perResp: string;
  perAnula: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class EjemplarService {

  private url = `${environment.apiUrl}/api/ejemplares`;

  constructor(private http: HttpClient) {}

  listarPorTexto(
    codt: number,
    estado?: number
  ): Observable<Ejemplar[]> {

    let params = new HttpParams();

    if (estado !== undefined) {
      params = params.set('estado', estado);
    }

    return this.http.get<Ejemplar[]>(
      `${this.url}/texto/${codt}`,
      { params }
    );
  }

  obtener(codinv: number): Observable<Ejemplar> {
    return this.http.get<Ejemplar>(
      `${this.url}/${codinv}`
    );
  }

  registrar(
    codt: number,
    codinv: number
  ): Observable<Ejemplar> {

    return this.http.post<Ejemplar>(
      this.url,
      { codt, codinv }
    );
  }

  modificar(
    codinvAnterior: number,
    codinvNuevo: number
  ): Observable<Ejemplar> {

    return this.http.put<Ejemplar>(
      `${this.url}/${codinvAnterior}`,
      { codinvNuevo }
    );
  }

  darBaja(codinv: number): Observable<boolean> {
    return this.http.put<boolean>(
      `${this.url}/${codinv}/baja`,
      {}
    );
  }

  habilitar(codinv: number): Observable<boolean> {
    return this.http.put<boolean>(
      `${this.url}/${codinv}/habilitar`,
      {}
    );
  }
}
