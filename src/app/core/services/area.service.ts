
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export interface Area {
  coda: number;
  nombre: string;
  estado: number;
}

export interface PaginaAreas {
  content: Area[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({
  providedIn: 'root'
})
export class AreaService {

  private url = `${environment.apiUrl}/api/areas`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Area[]> {
    return this.http.get<Area[]>(this.url);
  }

  buscar(
    nombre: string = '',
    estado: number | null = null,
    pagina: number = 0
  ): Observable<PaginaAreas> {

    let params = new HttpParams()
      .set('nombre', nombre)
      .set('pagina', pagina.toString());

    if (estado !== null) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PaginaAreas>(
      `${this.url}/buscar`,
      { params }
    );
  }

  obtener(coda: number): Observable<Area> {
    return this.http.get<Area>(`${this.url}/${coda}`);
  }

  registrar(area: Pick<Area, 'nombre'>): Observable<Area> {
    return this.http.post<Area>(this.url, area);
  }

  modificar(coda: number, area: Area): Observable<Area> {
    return this.http.put<Area>(
      `${this.url}/${coda}`,
      area
    );
  }

  darDeBaja(coda: number): Observable<void> {
    return this.http.put<void>(
      `${this.url}/${coda}/baja`,
      {}
    );
  }

  habilitar(coda: number): Observable<void> {
    return this.http.put<void>(
      `${this.url}/${coda}/habilitar`,
      {}
    );
  }
}
