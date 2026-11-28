
import { Component } from '@angular/core';
import { BusquedaDigital } from '../busqueda-digital/busqueda-digital';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [BusquedaDigital],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home {

}
