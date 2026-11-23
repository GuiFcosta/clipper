import type { StyleCategory } from '../data/mockLandingData';

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface BarberShopDto {
  id: number;
  name: string;
  address: string;
  phoneNumber: string;
  email: string;
  barbersIds: number[] | null;
  averageRating: number;
  totalReviews: number;
}

export interface ServiceDto {
  id: number;
  name: string;
  duration: number;
  description: string;
  price: number;
  isActive: boolean;
  barberShopId: number;
}

export interface BarberDto {
  id: number;
  name: string;
  email: string;
  phoneNumber: string;
  nif: string;
  address: string;
  barberShopId: number | null;
  averageRating: number;
  totalReviews: number;
}

export interface LandingBarbershop {
  id: number;
  name: string;
  address: string;
  neighborhood: string;
  styleTag: string;
  category: Exclude<StyleCategory, 'todos'>;
  rating: string;
  reviewsCount: number;
  bio: string;
  startingPrice: string;
  minPriceValue: number;
  imageUrl: string;
  slots: string[];
  totalSlotsToday: number;
  primaryBarber: BarberDto | null;
  primaryService: ServiceDto | null;
  services: ServiceDto[];
  posClass: string;
}
