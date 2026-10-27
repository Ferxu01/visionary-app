export interface User {
  id: string;
  nombre: string;
  apellidos: string;
  correo: string;
  foto?: string;
  rol: 'admin' | 'user' | 'Alumno';
}

export type Teacher = User;
export type Student = User;
