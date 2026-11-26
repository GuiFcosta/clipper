export interface RadarPriceItem {
  label: string;
  price: string;
  duration: string;
  highlight?: boolean;
}

export interface RadarSlot {
  time: string;
  barberTag?: string;
  variant: 'primary' | 'live' | 'last' | 'default';
}

export interface RadarBarbershop {
  id: string;
  hubCode: string;
  name: string;
  neighborhood: string;
  distanceKm: number;
  distanceLabel: string;
  address: string;
  description: string;
  rating: number;
  reviewsCount: string;
  availableBenches: number;
  totalBenches: number;
  isLastSpot?: boolean;
  estimatedCheckinMin: number;
  openLate: boolean;
  acceptsPix1Click: boolean;
  prices: RadarPriceItem[];
  slotsTitle: string;
  slots: RadarSlot[];
  extraSlotsLabel?: string;
  barberInitials?: string[];
  footerNote: string;
  mapCoords: { x: number; y: number };
  latitude?: number;
  longitude?: number;
  rawAddress?: string;
  city?: string;
  pinLabel: string;
  featuredBarber: string;
  featuredSpecialty: string;
}

export const RADAR_BARBERSHOPS: RadarBarbershop[] = [
  {
    id: 'grid-lab-01',
    hubCode: 'HUB #01-CHI',
    name: 'GRID // BARBER LAB 01',
    neighborhood: 'Chiado',
    city: 'Lisboa',
    distanceKm: 0.4,
    distanceLabel: '400m de si',
    rawAddress: 'Rua Garrett 88, Chiado, Lisboa',
    address:
      'Rua Garrett, 88, Chiado, Lisboa • Bancadas tech climatizadas com toalha quente japonesa, cerveja artesanal em torneira e visagismo milimétrico estruturado.',
    description: 'Bancadas tech climatizadas com toalha quente japonesa.',
    rating: 4.96,
    reviewsCount: '520',
    availableBenches: 3,
    totalBenches: 4,
    estimatedCheckinMin: 4,
    openLate: true,
    acceptsPix1Click: true,
    prices: [
      { label: 'CORTE FADE', price: 'R$ 85', duration: '[30m]' },
      { label: 'CORTE + BARBA', price: 'R$ 135', duration: '[45m]', highlight: true },
      { label: 'BARBATERAPIA', price: 'R$ 65', duration: '[25m]' },
    ],
    slotsTitle: 'SLOTS IMEDIATOS DE BANCADA',
    slots: [
      { time: '15:15', barberTag: '⚡ MESTRE DIEGO', variant: 'primary' },
      { time: '15:45', variant: 'default' },
      { time: '16:00', variant: 'default' },
      { time: '16:30', variant: 'default' },
    ],
    extraSlotsLabel: '+6 horários hoje',
    barberInitials: ['DR', 'LP', 'AS'],
    footerNote: '3 barbeiros em atendimento',
    mapCoords: { x: 425, y: 415 },
    latitude: 38.7107,
    longitude: -9.1421,
    pinLabel: 'LAB 01 • 15:15 ⚡',
    featuredBarber: 'Mestre Diego R.',
    featuredSpecialty: 'Visagismo & Degradê',
  },
  {
    id: 'vertice-studio',
    hubCode: 'HUB #02-LIB',
    name: 'VÉRTICE STUDIO TECH',
    neighborhood: 'Av. da Liberdade',
    city: 'Lisboa',
    distanceKm: 1.1,
    distanceLabel: '1.1km de si',
    rawAddress: 'Avenida da Liberdade 144, Lisboa',
    address:
      'Avenida da Liberdade, 144, Lisboa • Espaço moderno focado em cortes milimétricos com lâmina de precisão e escaneamento capilar 3D.',
    description: 'Espaço moderno focado em cortes milimétricos.',
    rating: 4.98,
    reviewsCount: '840',
    availableBenches: 2,
    totalBenches: 3,
    estimatedCheckinMin: 9,
    openLate: false,
    acceptsPix1Click: true,
    prices: [
      { label: 'CORTE PRECISION', price: 'R$ 95', duration: '[35m]' },
      { label: 'CORTE + BARBA', price: 'R$ 150', duration: '[45m]', highlight: true },
      { label: 'VISAGISMO 3D', price: 'INCLUSO', duration: '[10m]' },
    ],
    slotsTitle: 'SLOTS LIVRES CONFIRMADOS',
    slots: [
      { time: '15:30', variant: 'default' },
      { time: '16:00', variant: 'default' },
      { time: '16:45', variant: 'default' },
      { time: '17:15', variant: 'default' },
    ],
    extraSlotsLabel: '+9 slots',
    footerNote: 'Mestres Renan & Thiago disponíveis',
    mapCoords: { x: 420, y: 690 },
    latitude: 38.7198,
    longitude: -9.1456,
    pinLabel: 'VÉRTICE • 15:30',
    featuredBarber: 'Mestre Renan',
    featuredSpecialty: 'Precision & Tesoura',
  },
  {
    id: 'kinetic-cuts',
    hubCode: 'HUB #03-PRE',
    name: 'KINETIC CUTS HUB',
    neighborhood: 'Príncipe Real',
    city: 'Lisboa',
    distanceKm: 1.5,
    distanceLabel: '1.5km de si',
    rawAddress: 'Rua Dom Pedro V 56, Príncipe Real, Lisboa',
    address:
      'Rua Dom Pedro V, 56, Príncipe Real, Lisboa • Clássicos e street fades com café expresso de torra especial e lounge musical com acústica tratada.',
    description: 'Clássicos e street fades com lounge musical.',
    rating: 4.92,
    reviewsCount: '310',
    availableBenches: 4,
    totalBenches: 5,
    estimatedCheckinMin: 14,
    openLate: true,
    acceptsPix1Click: true,
    prices: [
      { label: 'CORTE URBANO', price: 'R$ 80', duration: '[35m]' },
      { label: 'CORTE + BARBA TERAPIA', price: 'R$ 130', duration: '[50m]', highlight: true },
    ],
    slotsTitle: 'SLOTS DISPONÍVEIS AGORA',
    slots: [
      { time: '15:00', barberTag: '⚡', variant: 'live' },
      { time: '15:45', variant: 'default' },
      { time: '16:15', variant: 'default' },
      { time: '17:00', variant: 'default' },
    ],
    extraSlotsLabel: '+12 slots',
    footerNote: '4 bancadas operando em tempo real',
    mapCoords: { x: 290, y: 230 },
    latitude: 38.7161,
    longitude: -9.1486,
    pinLabel: 'KINETIC • 15:00',
    featuredBarber: 'Lucas Prado',
    featuredSpecialty: 'Street Fade & Mullet',
  },
  {
    id: 'mono-grooming',
    hubCode: 'HUB #04-SAL',
    name: 'MONO GROOMING CO.',
    neighborhood: 'Saldanha',
    city: 'Lisboa',
    distanceKm: 2.3,
    distanceLabel: '2.3km de si',
    rawAddress: 'Avenida Fontes Pereira de Melo 35, Saldanha, Lisboa',
    address:
      'Avenida Fontes Pereira de Melo, 35, Saldanha, Lisboa • Ateliê minimalista com atendimento premium individualizado, cabines privativas e barbearia clássica inglesa.',
    description: 'Ateliê minimalista com cabines privativas.',
    rating: 4.99,
    reviewsCount: '1.120',
    availableBenches: 1,
    totalBenches: 4,
    isLastSpot: true,
    estimatedCheckinMin: 18,
    openLate: true,
    acceptsPix1Click: false,
    prices: [
      { label: 'CORTE EXCLUSIVO', price: 'R$ 110', duration: '[40m]' },
      { label: 'RITUAL COMPLETO', price: 'R$ 175', duration: '[55m]', highlight: true },
    ],
    slotsTitle: 'ÚLTIMO HORÁRIO DISPONÍVEL NESTE TURNO',
    slots: [
      { time: '15:45', barberTag: '[ÚLTIMO]', variant: 'last' },
      { time: '17:15', variant: 'default' },
    ],
    footerNote: 'Mestre Henrique em atendimento',
    mapCoords: { x: 580, y: 290 },
    latitude: 38.7315,
    longitude: -9.1458,
    pinLabel: 'MONO • 15:45 [1 VAGA]',
    featuredBarber: 'Mestre Henrique',
    featuredSpecialty: 'Ritual Clássico Inglês',
  },
];
