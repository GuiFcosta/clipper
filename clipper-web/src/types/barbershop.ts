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
  neighborhood?: string;
  city?: string;
  phoneNumber: string;
  email: string;
  styleCategory?: string;
  styleTag?: string;
  description?: string;
  bio?: string;
  openingTime?: string;
  closingTime?: string;
  openUntil?: string;
  acceptsCash?: boolean;
  acceptsMbWay?: boolean;
  acceptsPix?: boolean;
  latitude?: string;
  longitude?: string;
  imageUrl?: string;
  galleryImages?: string[] | null;
  barbersIds: number[] | null;
  averageRating: number;
  totalReviews: number;
}

export interface BarberShopRadarFilterDto {
  page?: number;
  pageSize?: number;
  search?: string;
  service?: string;
  category?: string;
  minRating?: number;
  openLate?: boolean;
  acceptsPix?: boolean;
  liveOnly?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sortBy?: 'slot' | 'distance' | 'rating';
}

export interface BarberShopRadarItemDto {
  id: number;
  name: string;
  address: string;
  neighborhood: string;
  city: string;
  styleCategory: string;
  styleTag: string;
  bio: string;
  description: string;
  imageUrl: string;
  galleryImages: string[];
  openingTime: string;
  closingTime: string;
  openUntil: string;
  acceptsPix: boolean;
  acceptsCash: boolean;
  acceptsMbWay: boolean;
  latitude: string;
  longitude: string;
  distanceKm: number | null;
  averageRating: number;
  totalReviews: number;
  startingPrice: number;
  nextSlots: string[];
  totalAvailableSlotsToday: number;
  availableBenches: number;
  primaryBarberId: number | null;
  primaryBarberName: string | null;
  primaryServiceId: number | null;
  primaryServiceName: string | null;
}

export interface BarberShopRadarResponseDto {
  items: BarberShopRadarItemDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalAvailableSlotsToday: number;
  totalAvailableBenchesNow: number;
}

export interface ServiceDto {
  id: number;
  name: string;
  duration: number;
  bufferMinutes?: number;
  description: string;
  price: number;
  isActive: boolean;
  includesServiceIds?: number[];
  barberShopId: number;
}

export interface ServiceCreateDto {
  name: string;
  duration: number;
  bufferMinutes?: number;
  description: string;
  price: number;
  isActive?: boolean;
  includesServiceIds?: number[];
  barberShopId?: number;
}

export interface BarberDto {
  id: number;
  name: string;
  email: string;
  phoneNumber: string;
  nif: string;
  address: string;
  bench?: string;
  specialties?: string[];
  tags?: string[];
  avatarUrl?: string;
  isOnline?: boolean;
  commissionPercentage?: number;
  completedCutsCount?: number;
  barberShopId: number | null;
  averageRating: number;
  totalReviews: number;
  hasPendingInvite?: boolean;
}

export interface BarberCreateDto {
  name: string;
  email: string;
  password: string;
  phoneNumber: string;
  nif: string;
  address: string;
  bench?: string;
  specialties?: string[];
  avatarUrl?: string;
  isOnline?: boolean;
  commissionPercentage?: number;
  barberShopId?: number;
}

export interface BarberInviteDto {
  name: string;
  email: string;
  phoneNumber: string;
  nif?: string;
  address?: string;
  bench?: string;
  specialties?: string[];
  avatarUrl?: string;
  commissionPercentage?: number;
  barberShopId?: number;
}

export interface BarberInviteResponseDto {
  barberId: number;
  name: string;
  email: string;
  barberShopId: number;
  inviteToken: string;
  expiresAtUtc: string;
}

export interface SlotHoldRequestDto {
  barberId: number;
  barberShopId?: number;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  serviceId?: number;
  serviceIds?: number[];
  durationMinutes?: number;
  holdDurationSeconds?: number;
  customerSessionId?: string;
}

export interface SlotHoldResponseDto {
  holdToken: string;
  barberId: number;
  barberShopId: number;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  expiresAtUtc: string;
  remainingSeconds: number;
}

export type AppointmentStatusValue =
  | 0
  | 1
  | 2
  | 3
  | 4
  | 'Pending'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled'
  | 'InChair';

export interface AppointmentServiceItemDto {
  serviceId: number;
  serviceName: string;
  durationMinutes: number;
  price: number;
}

export interface AppointmentDto {
  id: number;
  startTime: string; // "yyyy-MM-dd HH:mm"
  endTime: string;
  status: AppointmentStatusValue;
  notes?: string | null;
  bookingCode: string;
  paymentMethod: string;
  paymentStatus: string;
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  pixQrCodePayload?: string | null;
  checkedInAtUtc?: string | null;
  hasReview: boolean;
  customerId: number;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  customerVisitsCount: number;
  barberId: number;
  barberName?: string | null;
  barberBench?: string | null;
  barberShopId: number;
  barberShopName?: string | null;
  serviceId: number;
  serviceName?: string | null;
  serviceDuration: number;
  servicePrice?: number | null;
  serviceIds: number[];
  services: AppointmentServiceItemDto[];
}

export interface AppointmentCreateDto {
  appointmentTime: string; // "HH:mm"
  appointmentDate: string; // "YYYY-MM-DD"
  customerId?: number | null;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  barberId: number;
  barberShopId: number;
  serviceId: number;
  serviceIds?: number[];
  notes?: string;
  paymentMethod?: string;
  holdToken?: string;
}

export interface AppointmentGuestCreateDto {
  appointmentTime: string;
  appointmentDate: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  barberId: number;
  barberShopId: number;
  serviceId: number;
  serviceIds?: number[];
  notes?: string;
  paymentMethod?: string;
  holdToken?: string;
}

export interface PixChargeDto {
  appointmentId: number;
  bookingCode: string;
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  paymentStatus: string;
  pixCopyPastePayload: string;
  expiresAtUtc: string;
}

export interface CustomerStatsDto {
  customerId: number;
  completedAppointmentsCount: number;
  upcomingAppointmentsCount: number;
  cancelledAppointmentsCount: number;
  averageFrequencyDays: number;
  estimatedTimeSavedMinutes: number;
  totalSpent: number;
}

export interface QuickRebookItemDto {
  barberShopId: number;
  barberShopName: string;
  barberShopNeighborhood: string;
  barberShopImageUrl: string;
  barberId: number;
  barberName: string;
  barberBench: string;
  serviceId: number;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
  lastVisitedDate: string;
  nextAvailableDate: string;
  nextAvailableSlots: string[];
}

export interface NextCheckInDto {
  appointmentId: number;
  bookingCode: string;
  customerName: string;
  barberName: string;
  serviceName: string;
  startTime: string;
}

export interface BarberPerformanceDto {
  barberId: number;
  barberName: string;
  bench: string;
  isOnline: boolean;
  completedAppointments: number;
  revenue: number;
  commissionEarned: number;
  averageRating: number;
}

export interface TopServiceDto {
  serviceId: number;
  serviceName: string;
  bookingsCount: number;
  revenue: number;
}

export interface BarberShopDashboardDto {
  barberShopId: number;
  fromDate?: string | null;
  toDate?: string | null;
  totalAppointments: number;
  completedAppointments: number;
  confirmedAppointments: number;
  inChairAppointments: number;
  pendingAppointments: number;
  cancelledAppointments: number;
  cancellationRatePercentage: number;
  occupancyTodayPercentage: number;
  inChairNowCount: number;
  nextCheckIn?: NextCheckInDto | null;
  totalRevenue: number;
  estimatedRevenue: number;
  averageRating: number;
  totalReviews: number;
  barberPerformance: BarberPerformanceDto[];
  topServices: TopServiceDto[];
}

export interface TimeBlockDto {
  id: number;
  barberId?: number | null;
  barberShopId?: number | null;
  isWholeShop: boolean;
  startDateTime: string;
  endDateTime: string;
  reason: string;
  isRecurring: boolean;
  recurringDays: number[];
}

export interface TimeBlockCreateDto {
  barberId?: number | null;
  barberShopId?: number | null;
  startDateTime: string;
  endDateTime: string;
  reason: string;
  isRecurring?: boolean;
  recurringDays?: number[];
}

export interface ExternalIntegrationDto {
  id: number;
  barberShopId: number;
  name: string;
  provider: string;
  apiKeyPrefix: string;
  plainTextApiKey?: string | null;
  webhookUrl?: string | null;
  notifyOnAppointmentCreated: boolean;
  notifyOnAppointmentCancelled: boolean;
  notifyOnAppointmentCheckedIn: boolean;
  syncExternalAvailability: boolean;
  externalCalendarId?: string | null;
  isActive: boolean;
  createdAtUtc: string;
  lastSyncedAtUtc?: string | null;
}

export interface ExternalIntegrationCreateDto {
  barberShopId?: number | null;
  name: string;
  provider?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  notifyOnAppointmentCreated?: boolean;
  notifyOnAppointmentCancelled?: boolean;
  notifyOnAppointmentCheckedIn?: boolean;
  syncExternalAvailability?: boolean;
  externalCalendarId?: string;
}

export interface LandingBarbershop {
  id: number;
  name: string;
  address: string;
  neighborhood: string;
  city?: string;
  latitude?: number;
  longitude?: number;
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
