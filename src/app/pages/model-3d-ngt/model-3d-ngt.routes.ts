import { Routes } from '@angular/router';
import { provideNgtRenderer } from 'angular-three/dom';
import { Model3dNgtComponent } from './model-3d-ngt.component';

/** El renderer de angular-three solo se usa en esta ruta; el resto de la app usa el del DOM. */
export const routes: Routes = [
  { path: '', providers: [provideNgtRenderer()], component: Model3dNgtComponent },
];
