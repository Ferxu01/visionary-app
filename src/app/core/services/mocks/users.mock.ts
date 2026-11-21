import { User } from '../../models/user.model';

export const MOCK_USERS: User[] = [
  {
    id: 'u1',
    nombre: 'User Demo',
    apellidos: 'User Demo',
    correo: 'user.demo@example.com',
    foto: 'https://i.pravatar.cc/300?img=12',
    rol: 'Teacher', // Admin
  },
  {
    id: 'u2',
    nombre: 'David',
    apellidos: 'García Pérez',
    correo: 'david.garcia@medvision.com',
    foto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    rol: 'Student',
  },
  {
    id: 'u3',
    nombre: 'Sofía',
    apellidos: 'Rodríguez Gómez',
    correo: 'sofia.rodriguez@medvision.com',
    foto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
    rol: 'Student',
  },
  {
    id: 'u4',
    nombre: 'Alejandro',
    apellidos: 'Fernández Ruiz',
    correo: 'alejandro.fernandez@medvision.com',
    foto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    rol: 'Student',
  },
  {
    id: 'u5',
    nombre: 'Lucía',
    apellidos: 'Sánchez Torres',
    correo: 'lucia.sanchez@medvision.com',
    foto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    rol: 'Student',
  },
];
