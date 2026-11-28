
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export interface Proceso {
  codp: number;
  nombre: string;
  enlace: string;
  estado: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProcesoAsignacionService {

  private url = `${environment.apiUrl}/api/procesos`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Proceso[]> {
    return this.http.get<Proceso[]>(this.url);
  }

  listarAsignados(codm: number): Observable<number[]> {
    return this.http.get<number[]>(
      `${this.url}/asignados/${codm}`
    );
  }

  asignar(codm: number, codp: number): Observable<boolean> {
    return this.http.post<boolean>(
      `${this.url}/asignar/${codm}/${codp}`,
      {}
    );
  }

  quitar(codm: number, codp: number): Observable<boolean> {
    return this.http.delete<boolean>(
      `${this.url}/asignar/${codm}/${codp}`
    );
  }
}
