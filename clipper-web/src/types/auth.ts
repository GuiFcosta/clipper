export interface AuthResponse {
  isSuccess: boolean;
  message: string;
  token: string;
  refreshToken: string;
  expiresAtUtc: string | null;
}

export interface CurrentUser {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  role: string;
  roles: string[];
  stateAccount: string;
  barberShopId: number | null;
  barberId: number | null;
  customerId: number | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phoneNumber: string;
  role: 'Customer' | 'BarberShopOwner';
  nif?: string;
  address?: string;
  barberShopName?: string;
  barberShopAddress?: string;
  barberShopNeighborhood?: string;
  barberShopCity?: string;
  barberShopLatitude?: string;
  barberShopLongitude?: string;
}

export interface ProblemDetails {
  status?: number;
  title?: string;
  detail?: string;
  errorCode?: string;
  errors?: Record<string, string[]>;
}

export function checkIsB2BUser(user: CurrentUser | null): boolean {
  if (!user) return false;
  const b2bRoles = ['BarberShopOwner', 'Barber', 'Admin'];
  if (b2bRoles.includes(user.role)) return true;
  if (Array.isArray(user.roles) && user.roles.some((r) => b2bRoles.includes(r))) return true;
  return false;
}
