import { Student } from './user.model';

export interface Group {
  id: string;
  name: string;
  subject: string;
  students: Student['id'][];
}
