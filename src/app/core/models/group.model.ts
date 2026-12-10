import type { Student, Teacher } from './user.model';

export interface Group {
  id: string;
  name: string;
  subject: string;
  /** Un grupo tiene un único profesor: su propietario. */
  teacherId: Teacher['id'];
  students: Student['id'][];
}
