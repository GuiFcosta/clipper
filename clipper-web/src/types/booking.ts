export interface CheckoutServiceItem {
  id: string;
  numericId?: number;
  name: string;
  durationMin: number;
  price: number;
}

export interface CheckoutBookingState {
  shopId: string;
  numericShopId?: number;
  shopName: string;
  shopAddress: string;
  barberId?: number;
  barberName: string;
  barberInitials: string;
  barberBench: string;
  barberRating?: string;
  barberCutsCount?: number;
  dateLabel: string;
  dateIso?: string;
  startTime: string;
  endTime: string;
  totalDuration: number;
  totalPrice: number;
  holdToken?: string;
  holdRemainingSeconds?: number;
  services: CheckoutServiceItem[];
}
