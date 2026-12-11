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

/* ─── Alumnos generados (u6…u45) para probar la paginación y la búsqueda ─── */

const FIRST_NAMES = [
  'Marta',
  'Javier',
  'Elena',
  'Pablo',
  'Carmen',
  'Íñigo',
  'Laura',
  'Sergio',
  'Nuria',
  'Álvaro',
  'Paula',
  'Hugo',
  'Irene',
  'Rubén',
  'Andrea',
  'Mario',
  'Claudia',
  'Óscar',
  'Sara',
  'Adrián',
];
const SURNAMES = [
  'López',
  'Martínez',
  'González',
  'Hernández',
  'Jiménez',
  'Muñoz',
  'Álvarez',
  'Romero',
  'Navarro',
  'Gutiérrez',
  'Torres',
  'Domínguez',
  'Vázquez',
  'Ramos',
  'Gil',
  'Serrano',
];

const toEmailPart = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

MOCK_USERS.push(
  ...Array.from({ length: 40 }, (_, i): User => {
    const nombre = FIRST_NAMES[i % FIRST_NAMES.length];
    const surname1 = SURNAMES[(i * 3) % SURNAMES.length];
    const surname2 = SURNAMES[(i * 5 + 7) % SURNAMES.length];
    return {
      id: `u${i + 6}`,
      nombre,
      apellidos: `${surname1} ${surname2}`,
      correo: `${toEmailPart(nombre)}.${toEmailPart(surname1)}${i + 6}@medvision.com`,
      foto: `https://i.pravatar.cc/150?img=${(i % 70) + 1}`,
      rol: 'Student',
    };
  }),
);

/* ─── Usuarios para alternar de rol en la demo (ver `demo-mode.ts`) ───────── */

MOCK_USERS.push(
  {
    id: 'u46',
    nombre: 'Marina',
    apellidos: 'Castro Vidal',
    correo: 'marina.castro@medvision.com',
    rol: 'Admin',
  },
  {
    id: 'u47',
    nombre: 'Jorge',
    apellidos: 'Molina Sanz',
    correo: 'jorge.molina@medvision.com',
    rol: 'Teacher',
  },
  {
    id: 'u48',
    nombre: 'Noa',
    apellidos: 'Prieto Lara',
    correo: 'noa.prieto@example.com',
    rol: 'IndividualUser',
  },
);
