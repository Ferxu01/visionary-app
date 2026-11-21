export const roles = ['Admin', 'Teacher', 'Student', 'IndividualUser'] as const;

export type Role = (typeof roles)[number];

export enum Roles {
  ADMIN = 'Admin',
  TEACHER = 'Teacher',
  STUDENT = 'Student',
  USER_INDIV = 'IndividualUser',
}
