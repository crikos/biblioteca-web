
import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {

  login: string = '';
  password: string = '';
  mensaje: string = '';
  ingresando: boolean = false;

  @Output() loginCorrecto = new EventEmitter<string>();
  @Output() cancelarLogin = new EventEmitter<void>();

  constructor(private authService: AuthService) {
  }

  ingresar(): void {

    if (this.ingresando) {
      return;
    }

    this.mensaje = '';

    const loginIngresado = this.login.trim();

    if (loginIngresado === '') {
      this.mensaje = 'Introduce tu usuario.';
      return;
    }

    if (this.password === '') {
      this.mensaje = 'Introduce tu contraseña.';
      return;
    }

    this.ingresando = true;

    this.authService.login(loginIngresado, this.password)
      .subscribe({

        next: (respuesta: any) => {

          this.ingresando = false;

          if (respuesta?.acceso === true) {

            if (
              typeof respuesta.token !== 'string' ||
              respuesta.token.trim() === ''
            ) {
              this.mensaje =
                'El servidor no devolvió un token de autenticación.';
              return;
            }

            const nombreCompleto =
              typeof respuesta.nombreCompleto === 'string' &&
              respuesta.nombreCompleto.trim() !== ''
                ? respuesta.nombreCompleto
                : loginIngresado;

            sessionStorage.setItem('token', respuesta.token);
            sessionStorage.setItem('login', loginIngresado);
            sessionStorage.setItem('usuario', nombreCompleto);
            sessionStorage.setItem('lugar', respuesta.lugar ?? '');

            this.password = '';
            this.mensaje = 'Usuario autenticado';

            this.loginCorrecto.emit(nombreCompleto);

          } else {

            this.mensaje =
              respuesta?.mensaje ||
              'Usuario o contraseña incorrectos.';
          }
        },

        error: (error: HttpErrorResponse) => {

          this.ingresando = false;

          console.error(
            'Error al iniciar sesión:',
            error.status
          );

          if (error.status === 0) {

            this.mensaje =
              'No se pudo conectar con el servidor. Intenta nuevamente.';

          } else if (error.status === 401) {

            this.mensaje =
              'No se pudo iniciar sesión. Revisa tu usuario y contraseña.';

          } else if (error.status === 403) {

            this.mensaje =
              'No tienes permiso para realizar esta acción.';

          } else if (error.status >= 500) {

            this.mensaje =
              'Ocurrió un problema en el servidor. Intenta más tarde.';

          } else {

            this.mensaje =
              'No se pudo completar la solicitud. Revisa los datos e intenta nuevamente.';
          }
        }
      });
  }

  cancelar(): void {

    if (this.ingresando) {
      return;
    }

    this.login = '';
    this.password = '';
    this.mensaje = '';

    this.cancelarLogin.emit();
  }
}
