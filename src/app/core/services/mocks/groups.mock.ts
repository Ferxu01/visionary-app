import { Group } from '@core/models/group.model';
import { cycle, letter, range, seededRandom } from './mock-utils';

export const MOCK_GROUPS: Group[] = [
  {
    id: 'g1',
    name: 'Grupo A - Anatomía 3D',
    subject: 'Anatomía Humana',
    teacherId: 'u1',
    students: ['u2', 'u4', 'u5'],
  },
  {
    id: 'g2',
    name: 'Grupo B - Radiología',
    subject: 'Diagnóstico por Imagen',
    teacherId: 'u1',
    students: ['u2', 'u3'],
  },
  {
    id: 'g3',
    name: 'Grupo C - Neurocirugía',
    subject: 'Neurología Avanzada',
    teacherId: 'u1',
    students: ['u2'],
  },
];

/* ─── Datos generados para probar la paginación y la búsqueda ─────────────── */

// Grupo A con 29 alumnos: tres páginas en «Detalle de grupo» y en las notas de sus tests.
MOCK_GROUPS[0].students.push(...range(6, 30).map((n) => `u${n}`));

const SUBJECTS = [
  'Óptica Fisiológica',
  'Oftalmología Clínica',
  'Anatomía Ocular',
  'Optometría Pediátrica',
  'Contactología',
  'Patología Ocular',
  'Baja Visión',
  'Neurooftalmología',
];

const random = seededRandom(2026);

// Grupos D…Y (g4…g25). El último se queda sin alumnos para probar el estado vacío.
MOCK_GROUPS.push(
  ...range(4, 25).map((n): Group => {
    const subject = cycle(SUBJECTS, n);
    const size = n === 25 ? 0 : 3 + Math.floor(random() * 15);
    const first = 2 + Math.floor(random() * (45 - size - 1));
    return {
      id: `g${n}`,
      name: `Grupo ${letter(n - 1)} - ${subject}`,
      subject,
      teacherId: 'u1',
      students: range(first, first + size - 1).map((id) => `u${id}`),
    };
  }),
);
