
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

@Injectable({
  providedIn: 'root'
})
export class RolMeService {

  private url = `${environment.apiUrl}/api/rolme`;

  constructor(private http: HttpClient) {}

  listarAsignados(codr: number): Observable<number[]> {
    return this.http.get<number[]>(
      `${this.url}/asignados/${codr}`
    );
  }

  asignar(codr: number, codm: number): Observable<boolean> {
    return this.http.post<boolean>(
      `${this.url}/asignar/${codr}/${codm}`,
      {}
    );
  }

  quitar(codr: number, codm: number): Observable<boolean> {
    return this.http.delete<boolean>(
      `${this.url}/asignar/${codr}/${codm}`
    );
  }
}
