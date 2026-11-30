export type UserRole = 'Admin' | 'Lead' | 'Agent' | 'User';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt?: string;
}
