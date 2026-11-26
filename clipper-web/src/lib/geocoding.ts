export interface GeoCoordinate {
  lat: number;
  lng: number;
}

export interface GeocodedAddressResult {
  lat: number;
  lng: number;
  displayName: string;
  neighborhood?: string;
  city?: string;
}

export const DEFAULT_PORTUGAL_CENTER: GeoCoordinate = {
  lat: 38.7203,
  lng: -9.1464, // Av. da Liberdade / Chiado, Lisboa
};

const KNOWN_PORTUGAL_LOCATIONS: {
  keywords: string[];
  lat: number;
  lng: number;
  neighborhood: string;
  city: string;
}[] = [
  { keywords: ['avenida da liberdade', 'av. da liberdade', 'liberdade'], lat: 38.7203, lng: -9.1464, neighborhood: 'Avenida da Liberdade', city: 'Lisboa' },
  { keywords: ['chiado', 'garrett'], lat: 38.7107, lng: -9.1421, neighborhood: 'Chiado', city: 'Lisboa' },
  { keywords: ['príncipe real', 'principe real', 'dom pedro v'], lat: 38.7161, lng: -9.1486, neighborhood: 'Príncipe Real', city: 'Lisboa' },
  { keywords: ['bairro alto'], lat: 38.7138, lng: -9.1455, neighborhood: 'Bairro Alto', city: 'Lisboa' },
  { keywords: ['cais do sodré', 'cais do sodre', 'ribeira das naus'], lat: 38.7069, lng: -9.1445, neighborhood: 'Cais do Sodré', city: 'Lisboa' },
  { keywords: ['parque das nações', 'parque das nacoes', 'oriente'], lat: 38.7686, lng: -9.0945, neighborhood: 'Parque das Nações', city: 'Lisboa' },
  { keywords: ['alvalade', 'roma'], lat: 38.7534, lng: -9.1438, neighborhood: 'Alvalade', city: 'Lisboa' },
  { keywords: ['campo de ourique'], lat: 38.7167, lng: -9.1667, neighborhood: 'Campo de Ourique', city: 'Lisboa' },
  { keywords: ['saldanha', 'avenidas novas', 'picoas'], lat: 38.7336, lng: -9.1451, neighborhood: 'Saldanha', city: 'Lisboa' },
  { keywords: ['marquês de pombal', 'marques de pombal'], lat: 38.7253, lng: -9.15, neighborhood: 'Marquês de Pombal', city: 'Lisboa' },
  { keywords: ['alcântara', 'alcantara', 'lx factory'], lat: 38.7058, lng: -9.1742, neighborhood: 'Alcântara', city: 'Lisboa' },
  { keywords: ['belém', 'belem'], lat: 38.6976, lng: -9.2064, neighborhood: 'Belém', city: 'Lisboa' },
  { keywords: ['baixa', 'rossio', 'augusta'], lat: 38.7115, lng: -9.1369, neighborhood: 'Baixa', city: 'Lisboa' },
  { keywords: ['arroios', 'anjos', 'intendente'], lat: 38.7295, lng: -9.1355, neighborhood: 'Arroios', city: 'Lisboa' },
  { keywords: ['benfica'], lat: 38.7486, lng: -9.2008, neighborhood: 'Benfica', city: 'Lisboa' },
  { keywords: ['estrela', 'lapa', 'santos'], lat: 38.7111, lng: -9.1585, neighborhood: 'Estrela', city: 'Lisboa' },
  { keywords: ['cedofeita', 'miguel bombarda'], lat: 41.1558, lng: -8.6186, neighborhood: 'Cedofeita', city: 'Porto' },
  { keywords: ['boavista'], lat: 41.1579, lng: -8.6291, neighborhood: 'Boavista', city: 'Porto' },
  { keywords: ['foz do douro', 'foz'], lat: 41.1519, lng: -8.6744, neighborhood: 'Foz do Douro', city: 'Porto' },
  { keywords: ['ribeira'], lat: 41.1408, lng: -8.6131, neighborhood: 'Ribeira', city: 'Porto' },
  { keywords: ['aliados', 'santa catarina', 'clerigos', 'clérigos'], lat: 41.1485, lng: -8.6109, neighborhood: 'Baixa do Porto', city: 'Porto' },
  { keywords: ['matosinhos'], lat: 41.1844, lng: -8.6963, neighborhood: 'Matosinhos', city: 'Matosinhos' },
  { keywords: ['vila nova de gaia', 'gaia'], lat: 41.1336, lng: -8.6174, neighborhood: 'Gaia', city: 'Vila Nova de Gaia' },
  { keywords: ['cascais', 'estoril'], lat: 38.6979, lng: -9.4215, neighborhood: 'Cascais', city: 'Cascais' },
  { keywords: ['oeiras'], lat: 38.691, lng: -9.3109, neighborhood: 'Oeiras', city: 'Oeiras' },
  { keywords: ['sintra'], lat: 38.8029, lng: -9.3817, neighborhood: 'Sintra', city: 'Sintra' },
  { keywords: ['almada'], lat: 38.679, lng: -9.1569, neighborhood: 'Almada', city: 'Almada' },
  { keywords: ['amadora'], lat: 38.7595, lng: -9.2244, neighborhood: 'Amadora', city: 'Amadora' },
  { keywords: ['braga'], lat: 41.5454, lng: -8.4265, neighborhood: 'Centro', city: 'Braga' },
  { keywords: ['coimbra'], lat: 40.2033, lng: -8.4103, neighborhood: 'Centro', city: 'Coimbra' },
  { keywords: ['faro', 'algarve'], lat: 37.0194, lng: -7.9304, neighborhood: 'Centro', city: 'Faro' },
  { keywords: ['aveiro'], lat: 40.6405, lng: -8.6538, neighborhood: 'Centro', city: 'Aveiro' },
  { keywords: ['setúbal', 'setubal'], lat: 38.5244, lng: -8.8882, neighborhood: 'Centro', city: 'Setúbal' },
  { keywords: ['leiria'], lat: 39.7436, lng: -8.8071, neighborhood: 'Centro', city: 'Leiria' },
  { keywords: ['viseu'], lat: 40.6566, lng: -7.9125, neighborhood: 'Centro', city: 'Viseu' },
  { keywords: ['guimarães', 'guimaraes'], lat: 41.4425, lng: -8.2918, neighborhood: 'Centro', city: 'Guimarães' },
  { keywords: ['évora', 'evora'], lat: 38.5714, lng: -7.9093, neighborhood: 'Centro', city: 'Évora' },
  { keywords: ['funchal', 'madeira'], lat: 32.6669, lng: -16.9241, neighborhood: 'Centro', city: 'Funchal' },
  { keywords: ['porto'], lat: 41.1496, lng: -8.611, neighborhood: 'Baixa', city: 'Porto' },
  { keywords: ['lisboa'], lat: 38.7223, lng: -9.1393, neighborhood: 'Centro', city: 'Lisboa' },
];

const GEOCODE_CACHE_PREFIX = 'clipper_pt_geo_v1_';
const memoryCache = new Map<string, GeocodedAddressResult>();

export function parseCoordinateNumber(raw: string | number | undefined | null): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && Math.abs(raw) > 0.001) {
    return raw;
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const parsed = Number(raw.trim().replace(',', '.'));
    if (Number.isFinite(parsed) && Math.abs(parsed) > 0.001) {
      return parsed;
    }
  }
  return null;
}

export function resolveFallbackPortugalCoords(
  address: string,
  neighborhood?: string,
  seedIndex = 0,
): GeocodedAddressResult {
  const combined = `${address || ''} ${neighborhood || ''}`.toLowerCase();

  for (const loc of KNOWN_PORTUGAL_LOCATIONS) {
    if (loc.keywords.some((kw) => combined.includes(kw))) {
      return {
        lat: loc.lat,
        lng: loc.lng,
        displayName: address || `${loc.neighborhood}, ${loc.city}`,
        neighborhood: neighborhood || loc.neighborhood,
        city: loc.city,
      };
    }
  }

  // Deterministic spread around Lisbon center so distinct addresses never stack on the same point
  let hash = seedIndex * 31;
  for (let i = 0; i < combined.length; i += 1) {
    hash = (hash * 31 + combined.charCodeAt(i)) | 0;
  }
  const absHash = Math.abs(hash);
  const latOffset = ((absHash % 160) - 80) * 0.00016;
  const lngOffset = (((absHash >> 4) % 160) - 80) * 0.00018;

  return {
    lat: Number((DEFAULT_PORTUGAL_CENTER.lat + latOffset).toFixed(6)),
    lng: Number((DEFAULT_PORTUGAL_CENTER.lng + lngOffset).toFixed(6)),
    displayName: address || 'Lisboa, Portugal',
    neighborhood: neighborhood || 'Chiado',
    city: 'Lisboa',
  };
}

export async function geocodePortugalAddress(
  address: string,
  neighborhood?: string,
  city?: string,
): Promise<GeocodedAddressResult> {
  const cleanAddress = address.trim();
  if (!cleanAddress) {
    return resolveFallbackPortugalCoords('', neighborhood);
  }

  const cacheKey = `${cleanAddress.toLowerCase()}|${(neighborhood ?? '').toLowerCase()}|${(city ?? '').toLowerCase()}`;
  const mem = memoryCache.get(cacheKey);
  if (mem) return mem;

  try {
    const rawCached = localStorage.getItem(`${GEOCODE_CACHE_PREFIX}${cacheKey}`);
    if (rawCached) {
      const parsed = JSON.parse(rawCached) as GeocodedAddressResult;
      if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) {
        memoryCache.set(cacheKey, parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }

  try {
    const parts = [cleanAddress];
    if (neighborhood && !cleanAddress.toLowerCase().includes(neighborhood.toLowerCase())) {
      parts.push(neighborhood.trim());
    }
    if (city && !cleanAddress.toLowerCase().includes(city.toLowerCase())) {
      parts.push(city.trim());
    }
    const fullQuery = parts.join(', ');
    const queryWithCountry = fullQuery.toLowerCase().includes('portugal')
      ? fullQuery
      : `${fullQuery}, Portugal`;

    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=pt&addressdetails=1&limit=1&q=${encodeURIComponent(
      queryWithCountry,
    )}`;

    const res = await fetch(url, {
      headers: {
        'Accept-Language': 'pt-PT,pt;q=0.9',
      },
    });

    if (res.ok) {
      const data = (await res.json()) as Array<{
        lat?: string;
        lon?: string;
        display_name?: string;
        address?: Record<string, string>;
      }>;

      if (Array.isArray(data) && data.length > 0) {
        const item = data[0];
        const lat = parseCoordinateNumber(item.lat);
        const lng = parseCoordinateNumber(item.lon);

        if (lat !== null && lng !== null) {
          const addrObj = item.address ?? {};
          const detectedNeighborhood =
            neighborhood ||
            addrObj.suburb ||
            addrObj.neighbourhood ||
            addrObj.quarter ||
            addrObj.city_district ||
            addrObj.town ||
            'Centro';
          const detectedCity =
            city ||
            addrObj.city ||
            addrObj.town ||
            addrObj.municipality ||
            addrObj.county ||
            'Lisboa';

          const result: GeocodedAddressResult = {
            lat,
            lng,
            displayName: item.display_name || cleanAddress,
            neighborhood: detectedNeighborhood,
            city: detectedCity,
          };

          memoryCache.set(cacheKey, result);
          try {
            localStorage.setItem(`${GEOCODE_CACHE_PREFIX}${cacheKey}`, JSON.stringify(result));
          } catch {
            // Ignore quota errors
          }
          return result;
        }
      }
    }
  } catch {
    // Ignore network failures and use local Portugal lookup
  }

  const fallback = resolveFallbackPortugalCoords(cleanAddress, neighborhood);
  memoryCache.set(cacheKey, fallback);
  return fallback;
}

export function calculateHaversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}
