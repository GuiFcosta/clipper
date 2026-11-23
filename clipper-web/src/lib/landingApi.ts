import type { StyleCategory } from '../data/mockLandingData';
import type {
  BarberDto,
  BarberShopDto,
  LandingBarbershop,
  PagedResult,
  ServiceDto,
} from '../types/barbershop';
import { apiFetch } from './api';

const FALLBACK_IMAGES = [
  'https://lh3.googleusercontent.com/aida/ALJJyrDVUyPv5pc8r7MajDs5v2SCZ4PKsI4JKetfP3yCf7Dv4hYw54shaptgHTsWLPO3Ye-xNuIJME6To6Y1N0BuUMxUwL-PgtJgEiYC4iwRUhYkU6ae2FiFOPlSiNQavT2yYMywLFySMubHvZgQWqAmxP59uAXRkMMo90pBMu6d7H7gehktnNSsmI-4-uBCtf8NBUcXt_cXogCzFXjcvXDAXznMw36b9sK5vsxbk2zb72Y7y7QAPKt4cXY2mAEi',
  'https://lh3.googleusercontent.com/aida/ALJJyrApnL2z-TCuqsewM5DfSo-0jqNwuKnX_FuAJEOR_RWwYunm9FebEG0AbVGwio9iw1Yttp0QShqcgoMxa3O5-a5tX3bEP2zrb8XljfTK7SE-KhPLMgHPEZzZhsQdz_pDCNgywuTZT1v-Ut6X-Tl31awjxNivQ3H4Fidhu6NtKVcaAOQGQPbWRNutfGpo2WIMvo06GQWuYC2Tv-DG-h33JhZi5ZvbepDQN6_TMJqqzojqba4uumoER6LtXt8_',
  'https://lh3.googleusercontent.com/aida/ALJJyrCzJeYOiso62V8K1VbnL82eZUv4uWfffOFVNrQ45KoIHpzKbfBiaMg1TbfclLLtOZ00lbcLO5_8pMlh7IvAM2na7LNo89Tn5azRoHpvWTU3hISJkGG9r47oOzZapbJxn5H3BoL_JAak60Hp6hjetnGoHPdROPvK3HL_tfHNh_yMC5A38aQrus3hBEWDjD7IksaNUSsHs_ClDfx2kd_8KI20QZbdIbjn25KgMwNd2E-weUm9tMaY4t_zStUe',
];

const FALLBACK_STYLES: { category: Exclude<StyleCategory, 'todos'>; label: string }[] = [
  { category: 'classica', label: 'Clássica & Speakeasy' },
  { category: 'street', label: 'Street & Vinil' },
  { category: 'minimalista', label: 'Minimalista & Tech' },
];

const PIN_POSITIONS = [
  'top-[44%] left-[56%]',
  'top-[28%] left-[32%]',
  'top-[20%] left-[68%]',
  'top-[58%] left-[34%]',
];

function getTodayDateParam(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTimeSpan(raw: string): string {
  // Backend TimeSpan serializes as "HH:mm:ss" (or "HH:mm")
  const parts = raw.split(':');
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
  }
  return raw;
}

function extractNeighborhood(address: string): string {
  // Best-effort extraction from flat address string until backend provides structured neighborhood
  const parts = address.split(/[,-]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return parts[1];
  }
  return address || 'São Paulo';
}

export function formatCurrencyBRL(value: number): string {
  return `R$ ${value.toFixed(0)}`;
}

export async function fetchBarberShops(params: {
  page?: number;
  pageSize?: number;
  search?: string;
}): Promise<PagedResult<BarberShopDto>> {
  const query = new URLSearchParams();
  query.set('page', String(params.page ?? 1));
  query.set('pageSize', String(params.pageSize ?? 12));
  if (params.search && params.search.trim().length > 0) {
    query.set('search', params.search.trim());
  }

  return apiFetch<PagedResult<BarberShopDto>>(`/api/BarberShop?${query.toString()}`);
}

export async function fetchShopServices(barberShopId: number): Promise<ServiceDto[]> {
  const query = new URLSearchParams({
    barberShopId: String(barberShopId),
    isActive: 'true',
    page: '1',
    pageSize: '20',
  });
  const result = await apiFetch<PagedResult<ServiceDto>>(`/api/Service?${query.toString()}`);
  return result.items;
}

export async function fetchShopBarbers(barberShopId: number): Promise<BarberDto[]> {
  return apiFetch<BarberDto[]>(`/api/Barber/shop/${barberShopId}`);
}

export async function fetchAvailableSlots(
  barberId: number,
  date: string,
  serviceId: number,
): Promise<string[]> {
  const query = new URLSearchParams({
    barberId: String(barberId),
    date,
    serviceId: String(serviceId),
  });
  return apiFetch<string[]>(`/api/Availability?${query.toString()}`);
}

export interface LandingDataResult {
  shops: LandingBarbershop[];
  totalShopsCount: number;
  totalSlotsToday: number;
}

export async function fetchLandingData(params?: {
  locationQuery?: string;
  serviceQuery?: string;
}): Promise<LandingDataResult> {
  const pagedShops = await fetchBarberShops({
    page: 1,
    pageSize: 12,
    search: params?.locationQuery,
  });

  const today = getTodayDateParam();
  const serviceFilter = params?.serviceQuery?.trim().toLowerCase() ?? '';

  const enriched = await Promise.all(
    pagedShops.items.map(async (shop, index): Promise<LandingBarbershop | null> => {
      const [servicesRes, barbersRes] = await Promise.allSettled([
        fetchShopServices(shop.id),
        fetchShopBarbers(shop.id),
      ]);

      const services = servicesRes.status === 'fulfilled' ? servicesRes.value : [];
      const barbers = barbersRes.status === 'fulfilled' ? barbersRes.value : [];

      if (serviceFilter) {
        const matchesService = services.some((s) =>
          s.name.toLowerCase().includes(serviceFilter) ||
          s.description.toLowerCase().includes(serviceFilter),
        );
        if (!matchesService) {
          return null;
        }
      }

      const sortedServices = [...services].sort((a, b) => a.price - b.price);
      const primaryService = sortedServices[0] ?? null;
      const primaryBarber = barbers[0] ?? null;

      let formattedSlots: string[] = [];
      if (primaryBarber && primaryService) {
        try {
          const rawSlots = await fetchAvailableSlots(primaryBarber.id, today, primaryService.id);
          formattedSlots = rawSlots.map(formatTimeSpan);
        } catch {
          formattedSlots = [];
        }
      }

      const styleFallback = FALLBACK_STYLES[index % FALLBACK_STYLES.length];
      const minPriceValue = primaryService ? primaryService.price : 0;

      return {
        id: shop.id,
        name: shop.name,
        address: shop.address,
        neighborhood: extractNeighborhood(shop.address),
        styleTag: styleFallback.label,
        category: styleFallback.category,
        rating: shop.averageRating > 0 ? shop.averageRating.toFixed(1) : 'Novo',
        reviewsCount: shop.totalReviews,
        bio:
          primaryService?.description ||
          'Atendimento com hora marcada, técnica apurada e ambiente pensado para você.',
        startingPrice: primaryService ? formatCurrencyBRL(primaryService.price) : 'Sob consulta',
        minPriceValue,
        imageUrl: FALLBACK_IMAGES[index % FALLBACK_IMAGES.length],
        slots: formattedSlots.slice(0, 3),
        totalSlotsToday: formattedSlots.length,
        primaryBarber,
        primaryService,
        services,
        posClass: PIN_POSITIONS[index % PIN_POSITIONS.length],
      };
    }),
  );

  const validShops = enriched.filter((s): s is LandingBarbershop => s !== null);
  const totalSlotsToday = validShops.reduce((sum, shop) => sum + shop.totalSlotsToday, 0);

  return {
    shops: validShops,
    totalShopsCount: serviceFilter ? validShops.length : pagedShops.totalCount,
    totalSlotsToday,
  };
}
