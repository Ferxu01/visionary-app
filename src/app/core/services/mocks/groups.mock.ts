import { Group } from '@core/models/group.model';

export const MOCK_GROUPS: Group[] = [
  {
    id: 'g1',
    name: 'Grupo A - Anatomía 3D',
    subject: 'Anatomía Humana',
    students: ['usr_123456', '2', '4', '5'],
  },
  {
    id: 'g2',
    name: 'Grupo B - Radiología',
    subject: 'Diagnóstico por Imagen',
    students: ['usr_123456', '2', '3'],
  },
  {
    id: 'g3',
    name: 'Grupo C - Neurocirugía',
    subject: 'Neurología Avanzada',
    students: ['usr_123456', '2'],
  },
];
