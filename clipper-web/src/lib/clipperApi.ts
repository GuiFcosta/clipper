import {
  getBarbershopById,
  type BarbershopBarber,
  type BarbershopDetail,
  type BarbershopService,
  type TimeSlotOption,
} from '../data/mockBarbershopDetail';
import { RADAR_BARBERSHOPS, type RadarBarbershop, type RadarPriceItem } from '../data/mockRadarData';
import type {
  AppointmentCreateDto,
  AppointmentDto,
  AppointmentGuestCreateDto,
  BarberCreateDto,
  BarberDto,
  BarberInviteDto,
  BarberInviteResponseDto,
  BarberShopDashboardDto,
  BarberShopDto,
  BarberShopRadarFilterDto,
  BarberShopRadarItemDto,
  BarberShopRadarResponseDto,
  CustomerStatsDto,
  ExternalIntegrationCreateDto,
  ExternalIntegrationDto,
  PagedResult,
  PixChargeDto,
  QuickRebookItemDto,
  ServiceCreateDto,
  ServiceDto,
  SlotHoldRequestDto,
  SlotHoldResponseDto,
  TimeBlockCreateDto,
  TimeBlockDto,
} from '../types/barbershop';
import { apiFetch } from './api';
import {
  calculateHaversineDistanceKm,
  DEFAULT_PORTUGAL_CENTER,
  geocodePortugalAddress,
  parseCoordinateNumber,
  resolveFallbackPortugalCoords,
  type GeoCoordinate,
} from './geocoding';
import {
  extractNeighborhood,
  fetchAvailableSlots,
  fetchShopBarbers,
  fetchShopServices,
  formatCurrencyBRL,
  formatTimeSpan,
} from './landingApi';

const SLUG_TO_NUMERIC_ID: Record<string, number> = {
  'grid-lab-01': 1,
  'vertice-studio': 2,
  'kinetic-cuts': 3,
  'mono-grooming': 4,
};

const FALLBACK_MAP_COORDS = [
  { x: 425, y: 415 },
  { x: 420, y: 690 },
  { x: 290, y: 230 },
  { x: 580, y: 290 },
  { x: 350, y: 530 },
  { x: 510, y: 380 },
];

const FALLBACK_HERO_IMAGES = [
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDtZvkM4PbeRlyxwJWdXTY8nga17_RKgC353s41WoUKpMAi2gQAU8KMneOoTinq9mZRDmzrv4ysRMFD-TRKhtJHM924HFV99E0DoUMlGOxHPqxfcaipHjVe92YaY7gBYSPoBpGYOO90BBg72VLWG2ZzpXwmUI05g4w5A5fiUcb3qafvHfWi92KAkMU5joVxyiL_kiKS4fdxYhnIurjx_-mcwFSXk3wy9fQXIXNbCVuqZGH4uPQDDXlbWy-UGUiJ50eMTVYBoHFpXyeq',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuA_ivKZkFndw7z-mRC4oHSAbw9syoKqcyIwH7cG4y1r9f13RgGQ7eYGbcAZ60Z_TAjYRARDN63zRQUZmHXQpRhlddgLNauSBdBTiwh4OdQPWb0eDWGKt4mTg87zGv_wC4mCQGWXGYJBC6oeVj93YLc0cnevyyXGv00cRbEUTko5gbTOw7B6arrHQPQh4uFlmGQSmTxCvxp66P80t4YkxtAK5ATj28C4EKllZ_I5jSC_36CuIIQtRuTYcBc3EO0RolLMjhyfc_lzWnxB',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBgw3i6CElEe3Dv0g0ALT3wNNiV1L2MCXuk5-eapVLugujufae1LEbRQzNr-7uOcQ6yd8KIm8vUaWd_21LS6P6OAeXwOXdQkBcR9Swv5VNHKO73W0Nus-IxpmL4O1-OHHzJINBlEw0QIhmKQVosPP5A6M6K8ipeuXDMcxOPLW4Y-DZxQqCZJQ1YleuBosx3yK9spLmqBRaFdZYSjQb7n0OTDxz5CNUrkm-EDq0qhwzshQhaw6veAfMmhr9JcrNJR6D-oOVnYzoE1Yuq',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDHzHlMIfaKrBujOwVRB1Bj3T-KNRj-T1rOX_cr9BJ1QUK4JHF0wRgn8iCEa8oP-NgfAAtedKQuaQe0sTPuD1iuU0cz-1_ljLjGb9Oa_ZBKc8ltDJBgnR97eHS1W9OLcQtRXk8WKw6zgAVN8cSg7zl58hjrp0xiB4iXq1DtMv7qUQsOa9kNl_Uc_jdA-7PiQEIQiucNfDJlJ5jLwNpp-QT4e2lvqCh24orZ8QCgiAiw28Rr268q8-oWjZT0p6Fbt2k6OoScq96rxZRN',
];

export function resolveNumericShopId(rawId: string | number | undefined): number | null {
  if (typeof rawId === 'number' && Number.isFinite(rawId)) return rawId;
  if (!rawId) return null;
  const parsed = Number(rawId);
  if (Number.isInteger(parsed) && parsed > 0) return parsed;
  return SLUG_TO_NUMERIC_ID[rawId] ?? null;
}

export function getInitials(name: string): string {
  const parts = name
    .replace(/["']/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function buildUpcomingDates(daysCount = 5): { id: string; label: string }[] {
  const weekdayShort = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  const monthShort = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const base = new Date();
  const list: { id: string; label: string }[] = [];

  for (let i = 0; i < daysCount; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    const wd = weekdayShort[d.getDay()];
    const mon = monthShort[d.getMonth()];
    const prefix = i === 0 ? 'HOJE • ' : i === 1 ? 'AMANHÃ • ' : '';
    list.push({
      id: iso,
      label: `${prefix}${wd} ${dd} ${mon}`,
    });
  }

  return list;
}

/* ============================================================================
 * 1. RADAR API (/api/BarberShop/radar)
 * ========================================================================== */

export interface RadarBarbershopWithApi extends RadarBarbershop {
  numericShopId?: number;
  primaryBarberId?: number | null;
  primaryServiceId?: number | null;
  primaryServicePrice?: number;
  primaryServiceDuration?: number;
}

function mapRadarItemToFrontend(
  item: BarberShopRadarItemDto,
  index: number,
  services: ServiceDto[],
  resolvedCoords: GeoCoordinate,
  userCoords?: GeoCoordinate | null,
): RadarBarbershopWithApi {
  const refCenter = userCoords ?? DEFAULT_PORTUGAL_CENTER;
  const computedDist = calculateHaversineDistanceKm(
    refCenter.lat,
    refCenter.lng,
    resolvedCoords.lat,
    resolvedCoords.lng,
  );
  const distanceKm =
    item.distanceKm !== null && item.distanceKm !== undefined
      ? item.distanceKm
      : computedDist > 0
        ? computedDist
        : Number((0.4 + index * 0.6).toFixed(1));
  const distanceLabel =
    distanceKm < 1
      ? `${Math.round(distanceKm * 1000)}m de si`
      : `${distanceKm.toFixed(1)}km de si`;

  const closingHour = Number((item.closingTime || item.openUntil || '20:00').split(':')[0]);
  const openLate = Number.isFinite(closingHour) ? closingHour >= 21 : false;

  const prices: RadarPriceItem[] =
    services.length > 0
      ? services.slice(0, 3).map((s, idx) => ({
          label: s.name.toUpperCase(),
          price: formatCurrencyBRL(s.price),
          duration: `[${s.duration}m]`,
          highlight: idx === 0,
        }))
      : [
          {
            label: (item.primaryServiceName || 'CORTE & ACABAMENTO').toUpperCase(),
            price: item.startingPrice > 0 ? formatCurrencyBRL(item.startingPrice) : 'R$ 85',
            duration: '[35m]',
            highlight: true,
          },
        ];

  const nextSlots =
    item.nextSlots && item.nextSlots.length > 0
      ? item.nextSlots.map(formatTimeSpan)
      : ['15:30', '16:15', '17:00'];

  const availableBenches = Math.max(1, item.availableBenches || 2);
  const totalBenches = Math.max(availableBenches, availableBenches + 1);
  const isLastSpot = availableBenches === 1 && item.totalAvailableSlotsToday <= 2;

  const coords = FALLBACK_MAP_COORDS[index % FALLBACK_MAP_COORDS.length];
  const primaryService =
    services.find((s) => s.id === item.primaryServiceId) ?? services[0] ?? null;

  return {
    id: String(item.id),
    numericShopId: item.id,
    hubCode: `HUB #0${item.id}-${(item.neighborhood || 'LIS').slice(0, 3).toUpperCase()}`,
    name: item.name,
    neighborhood: item.neighborhood || extractNeighborhood(item.address),
    city: item.city || 'Lisboa',
    rawAddress: item.address,
    latitude: resolvedCoords.lat,
    longitude: resolvedCoords.lng,
    distanceKm,
    distanceLabel,
    address: item.description ? `${item.address} • ${item.description}` : item.address,
    description: item.bio || item.description || item.address,
    rating: item.averageRating > 0 ? Number(item.averageRating.toFixed(2)) : 4.95,
    reviewsCount: String(item.totalReviews > 0 ? item.totalReviews : 120),
    availableBenches,
    totalBenches,
    isLastSpot,
    estimatedCheckinMin: Math.max(4, Math.round(distanceKm * 7)),
    openLate,
    acceptsPix1Click: item.acceptsPix,
    prices,
    slotsTitle: 'HORÁRIOS DISPONÍVEIS HOJE',
    slots: nextSlots.map((time, idx) => ({
      time,
      variant: idx === 0 ? (isLastSpot ? 'last' : 'primary') : 'default',
    })),
    extraSlotsLabel:
      item.totalAvailableSlotsToday > nextSlots.length
        ? `+${item.totalAvailableSlotsToday - nextSlots.length} horários hoje`
        : undefined,
    footerNote: item.primaryBarberName
      ? `${item.primaryBarberName} disponível hoje`
      : `${availableBenches} bancadas operando em tempo real`,
    mapCoords: coords,
    pinLabel: `${item.name.split(' ')[0]} • ${nextSlots[0] ?? 'Hoje'}`,
    featuredBarber: item.primaryBarberName || 'Equipa Clipper',
    featuredSpecialty: item.styleTag || 'Corte & Visagismo',
    primaryBarberId: item.primaryBarberId,
    primaryServiceId: primaryService?.id ?? item.primaryServiceId,
    primaryServicePrice: primaryService?.price ?? (item.startingPrice || 90),
    primaryServiceDuration: primaryService?.duration ?? 40,
  };
}

export async function fetchRadarBarbershops(filter?: BarberShopRadarFilterDto): Promise<{
  shops: RadarBarbershopWithApi[];
  totalAvailableBenchesNow: number;
  fromApi: boolean;
}> {
  const query = new URLSearchParams();
  query.set('page', String(filter?.page ?? 1));
  query.set('pageSize', String(filter?.pageSize ?? 20));
  if (filter?.search) query.set('search', filter.search);
  if (filter?.service) {
    // Strip duration suffix like "Corte + Barba [45 min]" -> "Corte"
    const cleanService = filter.service.replace(/\[.*?\]/g, '').split('+')[0].trim();
    if (cleanService) query.set('service', cleanService);
  }
  if (filter?.category) query.set('category', filter.category);
  if (filter?.minRating !== undefined) query.set('minRating', String(filter.minRating));
  if (filter?.openLate !== undefined) query.set('openLate', String(filter.openLate));
  if (filter?.acceptsPix !== undefined) query.set('acceptsPix', String(filter.acceptsPix));
  if (filter?.liveOnly !== undefined) query.set('liveOnly', String(filter.liveOnly));
  if (filter?.lat !== undefined) query.set('lat', String(filter.lat));
  if (filter?.lng !== undefined) query.set('lng', String(filter.lng));
  if (filter?.radiusKm !== undefined) query.set('radiusKm', String(filter.radiusKm));
  if (filter?.sortBy) query.set('sortBy', filter.sortBy);

  const response = await apiFetch<BarberShopRadarResponseDto>(
    `/api/BarberShop/radar?${query.toString()}`,
  );

  // If filter with liveOnly or specific service returned 0 items, retry without strict liveOnly/service filter
  let items = response.items;
  if (items.length === 0 && (filter?.liveOnly || filter?.service || filter?.minRating || filter?.radiusKm)) {
    const fallbackRes = await apiFetch<BarberShopRadarResponseDto>(
      `/api/BarberShop/radar?page=1&pageSize=20&sortBy=${filter?.sortBy ?? 'slot'}`,
    );
    items = fallbackRes.items;
  }

  const userCoords =
    filter?.lat !== undefined && filter?.lng !== undefined
      ? { lat: filter.lat, lng: filter.lng }
      : null;

  const enriched = await Promise.all(
    items.map(async (item, index) => {
      let services: ServiceDto[] = [];
      try {
        services = await fetchShopServices(item.id);
      } catch {
        services = [];
      }

      let lat = parseCoordinateNumber(item.latitude);
      let lng = parseCoordinateNumber(item.longitude);

      if (lat === null || lng === null) {
        const geocoded = await geocodePortugalAddress(
          item.address,
          item.neighborhood,
          item.city,
        ).catch(() => resolveFallbackPortugalCoords(item.address, item.neighborhood, index));
        lat = geocoded.lat;
        lng = geocoded.lng;
      }

      return mapRadarItemToFrontend(
        item,
        index,
        services,
        { lat, lng },
        userCoords,
      );
    }),
  );

  const totalBenches =
    response.totalAvailableBenchesNow > 0
      ? response.totalAvailableBenchesNow
      : enriched.reduce((sum, s) => sum + s.availableBenches, 0);

  return {
    shops: enriched,
    totalAvailableBenchesNow: totalBenches,
    fromApi: true,
  };
}

/* ============================================================================
 * 2. BARBERSHOP DETAIL & AVAILABILITY (/api/BarberShop/{id}, /api/Availability)
 * ========================================================================== */

export interface BarbershopDetailWithApi extends BarbershopDetail {
  numericShopId?: number;
  galleryImages?: string[];
  barberNumericIds?: Record<string, number>;
  serviceNumericIds?: Record<string, number>;
}

export async function fetchBarberSlotsForDate(params: {
  barberId: number;
  dateIso: string;
  serviceIds?: number[];
  durationMinutes?: number;
}): Promise<TimeSlotOption[]> {
  const rawSlots = await fetchAvailableSlots(
    params.barberId,
    params.dateIso,
    params.serviceIds?.[0],
    {
      serviceIds: params.serviceIds,
      durationMinutes: params.durationMinutes,
    },
  );

  const formatted = rawSlots.map(formatTimeSpan);
  if (formatted.length === 0) {
    return [];
  }

  return formatted.map((time, index) => ({
    time,
    status: index === formatted.length - 1 && formatted.length <= 3 ? 'last' : 'available',
    label: index === 0 ? 'SLOT PRINCIPAL' : undefined,
  }));
}

export async function fetchBarbershopDetailById(
  rawId: string | undefined,
): Promise<BarbershopDetailWithApi> {
  const fallback = getBarbershopById(rawId);
  const numericId = resolveNumericShopId(rawId);

  if (!numericId) {
    return fallback;
  }

  const [shopDto, servicesDto, barbersDto] = await Promise.all([
    apiFetch<BarberShopDto>(`/api/BarberShop/${numericId}`),
    fetchShopServices(numericId).catch(() => [] as ServiceDto[]),
    fetchShopBarbers(numericId).catch(() => [] as BarberDto[]),
  ]);

  const dates = buildUpcomingDates(5);
  const todayIso = dates[0].id;

  const serviceNumericIds: Record<string, number> = {};
  const mappedServices: BarbershopService[] =
    servicesDto.length > 0
      ? servicesDto.map((s, idx) => {
          const strId = String(s.id);
          serviceNumericIds[strId] = s.id;
          return {
            id: strId,
            name: s.name,
            description:
              s.description ||
              'Procedimento executado com técnica de precisão e produtos selecionados.',
            durationMin: s.duration + (s.bufferMinutes ?? 0),
            price: s.price,
            badge: idx === 0 ? 'MAIS PEDIDO' : s.includesServiceIds?.length ? 'COMBO' : undefined,
            defaultSelected: idx === 0,
            includesServiceIds: s.includesServiceIds?.map(String),
          };
        })
      : fallback.services;

  const primaryServiceId = servicesDto[0]?.id;
  const primaryDuration = servicesDto[0]
    ? servicesDto[0].duration + (servicesDto[0].bufferMinutes ?? 0)
    : 30;

  const barberNumericIds: Record<string, number> = {};
  const slotsByBarber: Record<string, TimeSlotOption[]> = {};

  const mappedBarbers: BarbershopBarber[] =
    barbersDto.length > 0
      ? await Promise.all(
          barbersDto.map(async (b, idx) => {
            const strId = String(b.id);
            barberNumericIds[strId] = b.id;

            let slots: TimeSlotOption[] = [];
            try {
              slots = await fetchBarberSlotsForDate({
                barberId: b.id,
                dateIso: todayIso,
                serviceIds: primaryServiceId ? [primaryServiceId] : undefined,
                durationMinutes: primaryDuration,
              });
            } catch {
              slots = [];
            }

            if (slots.length === 0) {
              slots =
                fallback.slotsByBarber['diego-r'] ?? [
                  { time: '15:15', status: 'available', label: 'SLOT PRINCIPAL' },
                  { time: '16:15', status: 'available' },
                  { time: '17:15', status: 'available' },
                ];
            }

            slotsByBarber[strId] = slots;
            const firstOpen = slots.find((s) => s.status !== 'occupied')?.time ?? '15:15';
            const tags =
              b.specialties && b.specialties.length > 0
                ? b.specialties
                : b.tags && b.tags.length > 0
                  ? b.tags
                  : ['Fade & Precisão', 'Visagismo'];

            return {
              id: strId,
              bench: b.bench || `BANCADA #0${idx + 1}`,
              name: b.name,
              initials: getInitials(b.name),
              rating: b.averageRating > 0 ? b.averageRating.toFixed(2) : '4.95',
              cutsCount: b.completedCutsCount && b.completedCutsCount > 0 ? b.completedCutsCount : Math.max(40, b.totalReviews * 12 || 120),
              tags,
              nextAvailable: `LIVRE ÀS ${firstOpen}`,
            };
          }),
        )
      : fallback.barbers;

  const neighborhood = shopDto.neighborhood || extractNeighborhood(shopDto.address);
  const city = shopDto.city || 'São Paulo';
  const amenities: string[] = [];
  if (shopDto.acceptsPix !== false) amenities.push('PIX 1-CLICK');
  if (shopDto.acceptsCash) amenities.push('DINHEIRO & CARTÃO');
  if (shopDto.acceptsMbWay) amenities.push('MB WAY');
  if (shopDto.styleTag) amenities.push(shopDto.styleTag.toUpperCase());
  amenities.push('WI-FI & CAFÉ CORTESIA');

  const heroImageUrl =
    shopDto.imageUrl ||
    FALLBACK_HERO_IMAGES[(numericId - 1) % FALLBACK_HERO_IMAGES.length] ||
    fallback.heroImageUrl;

  const onlineBarbersCount =
    barbersDto.filter((b) => b.isOnline !== false).length || mappedBarbers.length;

  return {
    id: String(shopDto.id),
    numericShopId: shopDto.id,
    hubCode: `HUB #0${shopDto.id}-${neighborhood.slice(0, 3).toUpperCase()}`,
    cityLabel: `${city.toUpperCase()} (${neighborhood.toUpperCase()})`,
    name: shopDto.name,
    address: shopDto.address,
    distanceLabel: `${neighborhood} • ${city}`,
    availableBenches: onlineBarbersCount,
    totalBenches: Math.max(onlineBarbersCount, mappedBarbers.length),
    rating: shopDto.averageRating > 0 ? shopDto.averageRating.toFixed(2) : '4.95',
    reviewsCount: String(shopDto.totalReviews > 0 ? shopDto.totalReviews : 128),
    estimatedCheckin: '5 MIN',
    openUntil: shopDto.openUntil || shopDto.closingTime || '20:00',
    description:
      shopDto.description ||
      shopDto.bio ||
      fallback.description,
    amenities,
    heroImageUrl,
    heroImageAlt: `Espaço ${shopDto.name}`,
    galleryImages:
      shopDto.galleryImages && shopDto.galleryImages.length > 0
        ? shopDto.galleryImages
        : [heroImageUrl],
    services: mappedServices,
    barbers: mappedBarbers,
    dates,
    slotsByBarber: Object.keys(slotsByBarber).length > 0 ? slotsByBarber : fallback.slotsByBarber,
    barberNumericIds,
    serviceNumericIds,
  };
}

export async function holdSlotOnApi(payload: SlotHoldRequestDto): Promise<SlotHoldResponseDto> {
  return apiFetch<SlotHoldResponseDto>('/api/Availability/hold', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function releaseSlotHoldOnApi(holdToken: string): Promise<void> {
  await apiFetch<void>(`/api/Availability/hold/${encodeURIComponent(holdToken)}`, {
    method: 'DELETE',
  });
}

/* ============================================================================
 * 3. CHECKOUT & APPOINTMENTS (/api/Appointment)
 * ========================================================================== */

export async function createAppointmentOnApi(
  payload: AppointmentCreateDto,
): Promise<AppointmentDto> {
  return apiFetch<AppointmentDto>('/api/Appointment', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createGuestAppointmentOnApi(
  payload: AppointmentGuestCreateDto,
): Promise<AppointmentDto> {
  return apiFetch<AppointmentDto>('/api/Appointment/guest', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchOrCreatePixChargeOnApi(appointmentId: number): Promise<PixChargeDto> {
  return apiFetch<PixChargeDto>(`/api/Appointment/${appointmentId}/pix`);
}

export async function confirmPixPaymentOnApi(appointmentId: number): Promise<AppointmentDto> {
  return apiFetch<AppointmentDto>(`/api/Appointment/${appointmentId}/pix/confirm`, {
    method: 'POST',
  });
}

/* ============================================================================
 * 4. CUSTOMER AREA (/api/Appointment/me, /api/Customer/me/stats, /api/Customer/me/quick-rebook)
 * ========================================================================== */

export async function fetchMyAppointmentsOnApi(params?: {
  filter?: string;
  days?: number;
}): Promise<AppointmentDto[]> {
  const query = new URLSearchParams();
  if (params?.filter) query.set('filter', params.filter);
  if (params?.days !== undefined) query.set('days', String(params.days));
  const qs = query.toString();
  return apiFetch<AppointmentDto[]>(`/api/Appointment/me${qs ? `?${qs}` : ''}`);
}

export async function fetchMyCustomerStatsOnApi(): Promise<CustomerStatsDto> {
  return apiFetch<CustomerStatsDto>('/api/Customer/me/stats');
}

export async function fetchMyQuickRebookOnApi(): Promise<QuickRebookItemDto[]> {
  return apiFetch<QuickRebookItemDto[]>('/api/Customer/me/quick-rebook');
}

export async function cancelAppointmentOnApi(appointmentId: number): Promise<AppointmentDto> {
  return apiFetch<AppointmentDto>(`/api/Appointment/${appointmentId}/cancel`, {
    method: 'PATCH',
  });
}

/* ============================================================================
 * 5. B2B DASHBOARD (/api/BarberShop/{id}/dashboard, /api/Barber, /api/Service, /api/TimeBlock, /api/ExternalIntegration)
 * ========================================================================== */

export async function fetchBarberShopByIdOnApi(barberShopId: number): Promise<BarberShopDto> {
  return apiFetch<BarberShopDto>(`/api/BarberShop/${barberShopId}`);
}

export async function updateBarberShopOnApi(
  barberShopId: number,
  dto: BarberShopDto,
): Promise<void> {
  await apiFetch<void>(`/api/BarberShop/${barberShopId}`, {
    method: 'PUT',
    body: JSON.stringify(dto),
  });
}

export async function fetchBarberShopDashboardOnApi(
  barberShopId: number,
  fromDate?: string,
  toDate?: string,
): Promise<BarberShopDashboardDto> {
  const query = new URLSearchParams();
  if (fromDate) query.set('fromDate', fromDate);
  if (toDate) query.set('toDate', toDate);
  const qs = query.toString();
  return apiFetch<BarberShopDashboardDto>(
    `/api/BarberShop/${barberShopId}/dashboard${qs ? `?${qs}` : ''}`,
  );
}

export async function fetchShopAppointmentsOnApi(params: {
  barberShopId: number;
  date?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}): Promise<PagedResult<AppointmentDto>> {
  const query = new URLSearchParams({
    barberShopId: String(params.barberShopId),
    page: String(params.page ?? 1),
    pageSize: String(params.pageSize ?? 50),
  });
  if (params.date) query.set('date', params.date);
  if (params.fromDate) query.set('fromDate', params.fromDate);
  if (params.toDate) query.set('toDate', params.toDate);
  return apiFetch<PagedResult<AppointmentDto>>(`/api/Appointment?${query.toString()}`);
}

export async function checkInAppointmentOnApi(
  appointmentId: number,
  bookingCode?: string,
): Promise<AppointmentDto> {
  return apiFetch<AppointmentDto>(`/api/Appointment/${appointmentId}/check-in`, {
    method: 'PATCH',
    body: JSON.stringify({ bookingCode }),
  });
}

export async function completeAppointmentOnApi(appointmentId: number): Promise<AppointmentDto> {
  return apiFetch<AppointmentDto>(`/api/Appointment/${appointmentId}/complete`, {
    method: 'PATCH',
  });
}

export async function setBarberOnlineStatusOnApi(
  barberId: number,
  isOnline: boolean,
): Promise<BarberDto> {
  return apiFetch<BarberDto>(`/api/Barber/${barberId}/online`, {
    method: 'PATCH',
    body: JSON.stringify({ isOnline }),
  });
}

export async function createBarberOnApi(dto: BarberCreateDto): Promise<BarberDto> {
  return apiFetch<BarberDto>('/api/Barber', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export async function inviteBarberOnApi(dto: BarberInviteDto): Promise<BarberInviteResponseDto> {
  return apiFetch<BarberInviteResponseDto>('/api/Barber/invite', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export async function deleteBarberOnApi(barberId: number): Promise<void> {
  await apiFetch<void>(`/api/Barber/${barberId}`, {
    method: 'DELETE',
  });
}

export async function fetchAllShopServicesOnApi(barberShopId: number): Promise<ServiceDto[]> {
  const query = new URLSearchParams({
    barberShopId: String(barberShopId),
    page: '1',
    pageSize: '50',
  });
  const result = await apiFetch<PagedResult<ServiceDto>>(`/api/Service?${query.toString()}`);
  return result.items;
}

export async function createServiceOnApi(dto: ServiceCreateDto): Promise<ServiceDto> {
  return apiFetch<ServiceDto>('/api/Service', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export async function updateServiceOnApi(serviceId: number, dto: ServiceDto): Promise<void> {
  await apiFetch<void>(`/api/Service/${serviceId}`, {
    method: 'PUT',
    body: JSON.stringify(dto),
  });
}

export async function deleteServiceOnApi(serviceId: number): Promise<void> {
  await apiFetch<void>(`/api/Service/${serviceId}`, {
    method: 'DELETE',
  });
}

export async function fetchShopTimeBlocksOnApi(barberShopId: number): Promise<TimeBlockDto[]> {
  return apiFetch<TimeBlockDto[]>(`/api/TimeBlock/shop/${barberShopId}`);
}

export async function createTimeBlockOnApi(dto: TimeBlockCreateDto): Promise<TimeBlockDto> {
  return apiFetch<TimeBlockDto>('/api/TimeBlock', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export async function deleteTimeBlockOnApi(timeBlockId: number): Promise<void> {
  await apiFetch<void>(`/api/TimeBlock/${timeBlockId}`, {
    method: 'DELETE',
  });
}

export async function fetchExternalIntegrationsOnApi(
  barberShopId?: number,
): Promise<ExternalIntegrationDto[]> {
  const qs = barberShopId ? `?barberShopId=${barberShopId}` : '';
  return apiFetch<ExternalIntegrationDto[]>(`/api/ExternalIntegration${qs}`);
}

export async function createExternalIntegrationOnApi(
  dto: ExternalIntegrationCreateDto,
): Promise<ExternalIntegrationDto> {
  return apiFetch<ExternalIntegrationDto>('/api/ExternalIntegration', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export async function rotateExternalIntegrationKeyOnApi(
  integrationId: number,
): Promise<ExternalIntegrationDto> {
  return apiFetch<ExternalIntegrationDto>(`/api/ExternalIntegration/${integrationId}/rotate-key`, {
    method: 'POST',
  });
}

export async function deleteExternalIntegrationOnApi(integrationId: number): Promise<void> {
  await apiFetch<void>(`/api/ExternalIntegration/${integrationId}`, {
    method: 'DELETE',
  });
}

export { RADAR_BARBERSHOPS };
