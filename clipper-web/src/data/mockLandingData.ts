export type StyleCategory = 'todos' | 'classica' | 'street' | 'minimalista';

export interface MapPinItem {
  id: string;
  shopId: string;
  label: string;
  fullName: string;
  styleLabel: string;
  neighborhood: string;
  rating: string;
  nextSlot: string;
  imageUrl: string;
  posClass: string;
}

export interface ShowcaseBarbershop {
  id: string;
  name: string;
  neighborhood: string;
  distanceLabel: string;
  styleTag: string;
  category: Exclude<StyleCategory, 'todos'>;
  rating: string;
  reviewsCount: string;
  bio: string;
  startingPrice: string;
  imageUrl: string;
  slots: string[];
}

export interface CityCoverage {
  city: string;
  slots: number;
}

export const HERO_FILTER_PILLS: { id: StyleCategory; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'classica', label: 'Clássica & Speakeasy' },
  { id: 'street', label: 'Despojada & Street' },
  { id: 'minimalista', label: 'Minimalista & Tech' },
];

export const HERO_MAP_PINS: MapPinItem[] = [
  {
    id: 'dom-pedro',
    shopId: 'grid-lab-01',
    label: 'Dom Pedro • 15:15',
    fullName: 'Barbearia Dom Pedro (Clássica)',
    styleLabel: 'Clássica & Speakeasy',
    neighborhood: 'Jardins',
    rating: '4.9',
    nextSlot: '15:15',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDVUyPv5pc8r7MajDs5v2SCZ4PKsI4JKetfP3yCf7Dv4hYw54shaptgHTsWLPO3Ye-xNuIJME6To6Y1N0BuUMxUwL-PgtJgEiYC4iwRUhYkU6ae2FiFOPlSiNQavT2yYMywLFySMubHvZgQWqAmxP59uAXRkMMo90pBMu6d7H7gehktnNSsmI-4-uBCtf8NBUcXt_cXogCzFXjcvXDAXznMw36b9sK5vsxbk2zb72Y7y7QAPKt4cXY2mAEi',
    posClass: 'top-[44%] left-[56%]',
  },
  {
    id: 'atelier-mono',
    shopId: 'mono-grooming',
    label: 'Atelier Mono • 16:15',
    fullName: 'Mono Barber Lab (Minimalista)',
    styleLabel: 'Minimalista & Tech',
    neighborhood: 'Pinheiros',
    rating: '5.0',
    nextSlot: '16:15',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCzJeYOiso62V8K1VbnL82eZUv4uWfffOFVNrQ45KoIHpzKbfBiaMg1TbfclLLtOZ00lbcLO5_8pMlh7IvAM2na7LNo89Tn5azRoHpvWTU3hISJkGG9r47oOzZapbJxn5H3BoL_JAak60Hp6hjetnGoHPdROPvK3HL_tfHNh_yMC5A38aQrus3hBEWDjD7IksaNUSsHs_ClDfx2kd_8KI20QZbdIbjn25KgMwNd2E-weUm9tMaY4t_zStUe',
    posClass: 'top-[28%] left-[32%]',
  },
  {
    id: 'mare-navalha',
    shopId: 'kinetic-cuts',
    label: 'Maré & Navalha • 15:00',
    fullName: 'Maré & Vinil Studio (Street)',
    styleLabel: 'Street & Vinil',
    neighborhood: 'Vila Madalena',
    rating: '4.8',
    nextSlot: '15:00',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrApnL2z-TCuqsewM5DfSo-0jqNwuKnX_FuAJEOR_RWwYunm9FebEG0AbVGwio9iw1Yttp0QShqcgoMxa3O5-a5tX3bEP2zrb8XljfTK7SE-KhPLMgHPEZzZhsQdz_pDCNgywuTZT1v-Ut6X-Tl31awjxNivQ3H4Fidhu6NtKVcaAOQGQPbWRNutfGpo2WIMvo06GQWuYC2Tv-DG-h33JhZi5ZvbepDQN6_TMJqqzojqba4uumoER6LtXt8_',
    posClass: 'top-[20%] left-[68%]',
  },
  {
    id: 'mayfair',
    shopId: 'vertice-studio',
    label: 'Mayfair • 16:00',
    fullName: 'The Mayfair Atelier (Clássica)',
    styleLabel: 'Clássica & Speakeasy',
    neighborhood: 'Itaim Bibi',
    rating: '4.9',
    nextSlot: '16:00',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDVUyPv5pc8r7MajDs5v2SCZ4PKsI4JKetfP3yCf7Dv4hYw54shaptgHTsWLPO3Ye-xNuIJME6To6Y1N0BuUMxUwL-PgtJgEiYC4iwRUhYkU6ae2FiFOPlSiNQavT2yYMywLFySMubHvZgQWqAmxP59uAXRkMMo90pBMu6d7H7gehktnNSsmI-4-uBCtf8NBUcXt_cXogCzFXjcvXDAXznMw36b9sK5vsxbk2zb72Y7y7QAPKt4cXY2mAEi',
    posClass: 'top-[58%] left-[34%]',
  },
];

export const SHOWCASE_BARBERSHOPS: ShowcaseBarbershop[] = [
  {
    id: 'grid-lab-01',
    name: 'The Mayfair Atelier',
    neighborhood: 'Jardins',
    distanceLabel: '1.4 km',
    styleTag: 'Clássica & Speakeasy',
    category: 'classica',
    rating: '4.9',
    reviewsCount: '380',
    bio: 'Toalha quente, navalha tradicional e whisky cortesia em lounge reservado.',
    startingPrice: 'R$ 95',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDVUyPv5pc8r7MajDs5v2SCZ4PKsI4JKetfP3yCf7Dv4hYw54shaptgHTsWLPO3Ye-xNuIJME6To6Y1N0BuUMxUwL-PgtJgEiYC4iwRUhYkU6ae2FiFOPlSiNQavT2yYMywLFySMubHvZgQWqAmxP59uAXRkMMo90pBMu6d7H7gehktnNSsmI-4-uBCtf8NBUcXt_cXogCzFXjcvXDAXznMw36b9sK5vsxbk2zb72Y7y7QAPKt4cXY2mAEi',
    slots: ['15:15', '16:30', '17:45'],
  },
  {
    id: 'kinetic-cuts',
    name: 'Maré & Vinil Studio',
    neighborhood: 'Vila Madalena',
    distanceLabel: '2.1 km',
    styleTag: 'Street & Vinil',
    category: 'street',
    rating: '4.8',
    reviewsCount: '410',
    bio: 'Cortes modernos, fade preciso e discotecagem em vinil o dia inteiro.',
    startingPrice: 'R$ 80',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrApnL2z-TCuqsewM5DfSo-0jqNwuKnX_FuAJEOR_RWwYunm9FebEG0AbVGwio9iw1Yttp0QShqcgoMxa3O5-a5tX3bEP2zrb8XljfTK7SE-KhPLMgHPEZzZhsQdz_pDCNgywuTZT1v-Ut6X-Tl31awjxNivQ3H4Fidhu6NtKVcaAOQGQPbWRNutfGpo2WIMvo06GQWuYC2Tv-DG-h33JhZi5ZvbepDQN6_TMJqqzojqba4uumoER6LtXt8_',
    slots: ['15:00', '15:45', '17:00'],
  },
  {
    id: 'mono-grooming',
    name: 'Mono Barber Lab',
    neighborhood: 'Pinheiros',
    distanceLabel: '0.6 km',
    styleTag: 'Minimalista & Tech',
    category: 'minimalista',
    rating: '5.0',
    reviewsCount: '520',
    bio: 'Visagismo técnico, concreto aparente e silêncio produtivo para seu intervalo.',
    startingPrice: 'R$ 90',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCzJeYOiso62V8K1VbnL82eZUv4uWfffOFVNrQ45KoIHpzKbfBiaMg1TbfclLLtOZ00lbcLO5_8pMlh7IvAM2na7LNo89Tn5azRoHpvWTU3hISJkGG9r47oOzZapbJxn5H3BoL_JAak60Hp6hjetnGoHPdROPvK3HL_tfHNh_yMC5A38aQrus3hBEWDjD7IksaNUSsHs_ClDfx2kd_8KI20QZbdIbjn25KgMwNd2E-weUm9tMaY4t_zStUe',
    slots: ['16:15', '17:00', '18:30'],
  },
];

export const MAP_BACKGROUND_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuA0J8XimlBv6uK-i0JQVntyNLq50Aa8_3kAKpDoEz0wyVM7Y2ieYYl3Xz9BjOYZrBNUEdZd6kgt8sDEX60g12QhaccMMG_Ws2Vtvv9ETqdmCXLszwfftuUzwf1gtELNb4Jah_aR5odt3QpSQGzMrKBiT_FqijkAi46ii15oMgYyJEeLmTGyxvVLiVP6tDvMGSNGrsDqoH22lKo_SJR2JJDc6ts5pOo_tagLQL3uv7jkiCLAeF7o4zMQaJW_-NfCJs9Yc7nBeJuWRYw1';
