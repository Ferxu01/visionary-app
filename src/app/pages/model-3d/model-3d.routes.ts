import { Routes } from '@angular/router';
import { provideNgtRenderer } from 'angular-three/dom';
import { Model3dComponent } from './model-3d.component';

/** El renderer de angular-three solo se usa en esta ruta; el resto de la app usa el del DOM. */
export const routes: Routes = [
  { path: '', providers: [provideNgtRenderer()], component: Model3dComponent },
];
