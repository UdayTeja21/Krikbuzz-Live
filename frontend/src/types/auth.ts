export interface User {
  id: number;
  name: string;
  email: string;
  role: 'fan' | 'admin' | string;
  favorite_team?: string | null;
  avatar_color: string;
  created_at?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
