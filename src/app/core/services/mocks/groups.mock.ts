import { Group } from '@core/models/group.model';

export const MOCK_GROUPS: Group[] = [
  {
    id: 'g1',
    name: 'Grupo A - Anatomía 3D',
    subject: 'Anatomía Humana',
    students: ['u1', 'u2', 'u4', 'u5'],
  },
  {
    id: 'g2',
    name: 'Grupo B - Radiología',
    subject: 'Diagnóstico por Imagen',
    students: ['u1', 'u2', 'u3'],
  },
  {
    id: 'g3',
    name: 'Grupo C - Neurocirugía',
    subject: 'Neurología Avanzada',
    students: ['u1', 'u2'],
  },
];
