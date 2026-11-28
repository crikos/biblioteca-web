
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environment/environment';

export interface Tipo {
  codtipo: number;
  nombre: string;
  estado: number;
  sw: number;
}

export interface PaginaTipos {
  content: Tipo[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({
  providedIn: 'root'
})
export class TipoService {

  private url = `${environment.apiUrl}/api/tipos`;

  constructor(private http: HttpClient) {}

  
  listar(): Observable<Tipo[]> {
    return this.http.get<Tipo[]>(this.url);
  }

  
  buscar(
    nombre: string = '',
    estado: number | null = null,
    pagina: number = 0
  ): Observable<PaginaTipos> {

    let params = new HttpParams()
      .set('nombre', nombre)
      .set('pagina', pagina.toString());

    if (estado !== null) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PaginaTipos>(
      `${this.url}/buscar`,
      { params }
    );
  }

  
  obtener(codtipo: number): Observable<Tipo> {
    return this.http.get<Tipo>(
      `${this.url}/${codtipo}`
    );
  }


  
  registrar(
    tipo: Pick<Tipo, 'nombre' | 'sw'>
  ): Observable<Tipo> {

    return this.http.post<Tipo>(
      this.url,
      tipo
    );
  }



  
  modificar(
    codtipo: number,
    tipo: Tipo
  ): Observable<Tipo> {

    return this.http.put<Tipo>(
      `${this.url}/${codtipo}`,
      tipo
    );
  }

  
  darDeBaja(codtipo: number): Observable<void> {
    return this.http.put<void>(
      `${this.url}/${codtipo}/baja`,
      {}
    );
  }

  
  habilitar(codtipo: number): Observable<void> {
    return this.http.put<void>(
      `${this.url}/${codtipo}/habilitar`,
      {}
    );
  }
}
