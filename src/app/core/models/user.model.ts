import { Role } from './role.model';

export interface User {
  id: string;
  nombre: string;
  apellidos: string;
  correo: string;
  foto?: string;
  rol: Role;
}

export type Teacher = User;
export type Student = User;
