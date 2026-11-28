
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environment/environment';

export interface Texto {
  codt: number;
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  coda: number;
  code: number;
  estado: number;
}

export interface DatosTexto {
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  coda: number;
  code: number;
}

export interface TipoTexto {
  codtipo: number;
  docum: string | null;
}

export interface RegistroTexto {
  texto: DatosTexto;
  autores: number[];
  tipos: TipoTexto[];
}

export interface PaginaTextos {
  content: Texto[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TextoService {

  private url = `${environment.apiUrl}/api/textos`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Texto[]> {
    return this.http.get<Texto[]>(this.url);
  }

  buscar(
    titulo: string,
    estado: number | null,
    pagina: number
  ): Observable<PaginaTextos> {

    let params = new HttpParams()
      .set('titulo', titulo)
      .set('pagina', pagina.toString());

    if (estado !== null) {
      params = params.set('estado', estado.toString());
    }

    return this.http.get<PaginaTextos>(
      `${this.url}/buscar`,
      { params }
    );
  }

  obtener(codt: number): Observable<Texto> {
    return this.http.get<Texto>(
      `${this.url}/${codt}`
    );
  }

  registrar(datos: RegistroTexto): Observable<Texto> {
    return this.http.post<Texto>(
      `${this.url}/completo`,
      datos
    );
  }

  modificar(
    codt: number,
    datos: RegistroTexto
  ): Observable<Texto> {

    return this.http.put<Texto>(
      `${this.url}/${codt}/completo`,
      datos
    );
  }

  darBaja(codt: number): Observable<any> {
    return this.http.put(
      `${this.url}/${codt}/baja`,
      {}
    );
  }

  habilitar(codt: number): Observable<any> {
    return this.http.put(
      `${this.url}/${codt}/habilitar`,
      {}
    );
  }

    obtenerAutores(codt: number): Observable<{coda: number; codt: number}[]> {
    return this.http.get<{coda: number; codt: number}[]>(
        `${this.url}/${codt}/autores`
    );
    }

    obtenerTipos(codt: number): Observable<TipoTexto[]> {
    return this.http.get<TipoTexto[]>(
        `${this.url}/${codt}/tipos`
    );
    }


    subirDocumento(archivo: File): Observable<{ nombre: string }> {
    const datos = new FormData();
    datos.append('archivo', archivo);

    return this.http.post<{ nombre: string }>(
        `${this.url}/documento`,
        datos
    );
    }

}
