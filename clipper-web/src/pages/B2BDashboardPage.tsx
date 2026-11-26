import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Scissors,
  Trash2,
  UserPlus,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, tokenStorage } from '../lib/api';
import {
  checkInAppointmentOnApi,
  completeAppointmentOnApi,
  createBarberOnApi,
  createExternalIntegrationOnApi,
  createServiceOnApi,
  createTimeBlockOnApi,
  deleteBarberOnApi,
  deleteExternalIntegrationOnApi,
  deleteServiceOnApi,
  deleteTimeBlockOnApi,
  fetchAllShopServicesOnApi,
  fetchBarberShopByIdOnApi,
  fetchBarberShopDashboardOnApi,
  fetchExternalIntegrationsOnApi,
  fetchShopAppointmentsOnApi,
  fetchShopTimeBlocksOnApi,
  inviteBarberOnApi,
  rotateExternalIntegrationKeyOnApi,
  setBarberOnlineStatusOnApi,
  updateBarberShopOnApi,
  updateServiceOnApi,
} from '../lib/clipperApi';
import { geocodePortugalAddress } from '../lib/geocoding';
import { extractNeighborhood, fetchShopBarbers, getTodayDateParam } from '../lib/landingApi';
import type {
  AppointmentDto,
  AppointmentStatusValue,
  BarberDto,
  BarberShopDashboardDto,
  BarberShopDto,
  ExternalIntegrationDto,
  ServiceDto,
} from '../types/barbershop';

interface B2BReservation {
  id: string;
  numericId: number;
  code: string;
  bench: string;
  barberId: number;
  barberName: string;
  clientName: string;
  visitsLabel: string;
  timeRange: string;
  durationMin: number;
  services: string;
  price: number;
  paymentNote: string;
  clientNote?: string;
  status: 'in_chair' | 'confirmed' | 'completed';
}

interface B2BBarberConfig {
  id: string;
  numericId: number;
  bench: string;
  name: string;
  email: string;
  phoneNumber: string;
  rating: string;
  commission: string;
  tags: string[];
  online: boolean;
  hasPendingInvite?: boolean;
}

interface B2BServiceConfig {
  id: string;
  numericId: number;
  rawDto: ServiceDto;
  name: string;
  duration: string;
  buffer: string;
  price: string;
  active: boolean;
}

interface B2BTimeBlock {
  id: string;
  numericId: number;
  target: string;
  windowLabel: string;
  reason: string;
  recurringLabel: string;
}

function mapApiAppointmentStatus(status: AppointmentStatusValue): B2BReservation['status'] {
  if (status === 4 || status === 'InChair') return 'in_chair';
  if (status === 2 || status === 'Completed') return 'completed';
  return 'confirmed';
}

function mapApiAppointmentToReservation(
  a: AppointmentDto,
  index: number,
  barberBenchById: Record<number, string>,
): B2BReservation {
  const [, startTimePart] = (a.startTime || '').split(' ');
  const startLabel = startTimePart || '09:00';
  const endDate = a.endTime ? new Date(a.endTime) : null;
  const endLabel =
    endDate && !Number.isNaN(endDate.getTime())
      ? `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`
      : startLabel;

  const bench =
    a.barberBench ||
    barberBenchById[a.barberId] ||
    `Bancada #0${(index % 4) + 1}`;

  const visits = a.customerVisitsCount > 0 ? a.customerVisitsCount : 1;
  const visitsLabel = visits >= 10 ? `${visits} visitas • VIP` : `${visits} visita(s)`;

  return {
    id: String(a.id),
    numericId: a.id,
    code: a.bookingCode || `#CLP-${1000 + a.id}`,
    bench,
    barberId: a.barberId,
    barberName: a.barberName || 'Profissional',
    clientName: a.customerName || `Cliente #${a.customerId}`,
    visitsLabel,
    timeRange: `${startLabel} – ${endLabel}`,
    durationMin: a.serviceDuration || 30,
    services:
      a.serviceName ||
      (a.services?.length
        ? a.services.map((s) => s.serviceName).join(' + ')
        : 'Serviço'),
    price: a.finalPrice || a.servicePrice || 0,
    paymentNote:
      a.paymentStatus === 'Paid'
        ? `Pago (${a.paymentMethod})`
        : a.paymentMethod === 'pix'
          ? 'Pix'
          : 'Na barbearia',
    clientNote: a.notes || undefined,
    status: mapApiAppointmentStatus(a.status),
  };
}

function mapBarberDtoToConfig(b: BarberDto, idx: number): B2BBarberConfig {
  const bench = b.bench || `Bancada #0${idx + 1}`;
  return {
    id: String(b.id),
    numericId: b.id,
    bench,
    name: b.name,
    email: b.email,
    phoneNumber: b.phoneNumber,
    rating: b.averageRating > 0 ? b.averageRating.toFixed(2) : 'Novo',
    commission: `${b.commissionPercentage ?? 50}% comissão`,
    tags:
      b.specialties && b.specialties.length > 0
        ? b.specialties
        : b.tags && b.tags.length > 0
          ? b.tags
          : [],
    online: b.isOnline !== false,
    hasPendingInvite: b.hasPendingInvite,
  };
}

function mapServiceDtoToConfig(s: ServiceDto): B2BServiceConfig {
  return {
    id: String(s.id),
    numericId: s.id,
    rawDto: s,
    name: s.name,
    duration: `${s.duration} min`,
    buffer: `+${s.bufferMinutes ?? 0} min`,
    price: `R$ ${s.price.toFixed(2).replace('.', ',')}`,
    active: s.isActive,
  };
}

function getReferenceImagesForCode(
  code: string,
): { id: string; name: string; dataUrl: string }[] {
  try {
    const raw = localStorage.getItem(`clipper_ref_images_${code}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function B2BDashboardPage() {
  const { user, logout } = useAuth();
  const shopId = user?.barberShopId ?? null;

  const [activeTab, setActiveTab] = useState<'schedule' | 'team'>('schedule');
  const [viewMode, setViewMode] = useState<'Dia' | 'Semana' | 'Lista'>('Dia');
  const [isSyncing, setIsSyncing] = useState<boolean>(true);

  const [shopName, setShopName] = useState<string>(
    user?.fullName ? `Barbearia de ${user.fullName}` : 'Minha Barbearia',
  );
  const [shopAddress, setShopAddress] = useState<string>('');
  const [shopNeighborhood, setShopNeighborhood] = useState<string>('');
  const [shopDtoState, setShopDtoState] = useState<BarberShopDto | null>(null);
  const [editShopName, setEditShopName] = useState<string>('');
  const [editShopAddress, setEditShopAddress] = useState<string>('');
  const [editShopCity, setEditShopCity] = useState<string>('Lisboa');
  const [isSavingAddress, setIsSavingAddress] = useState<boolean>(false);
  const [addressSaveMsg, setAddressSaveMsg] = useState<string | null>(null);
  const [dashboardMetrics, setDashboardMetrics] = useState<BarberShopDashboardDto | null>(null);

  const [reservations, setReservations] = useState<B2BReservation[]>([]);
  const [selectedResId, setSelectedResId] = useState<string | null>(null);
  const [inspectorActionMsg, setInspectorActionMsg] = useState<string | null>(null);

  const [barbers, setBarbers] = useState<B2BBarberConfig[]>([]);
  const [services, setServices] = useState<B2BServiceConfig[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<B2BTimeBlock[]>([]);
  const [integrations, setIntegrations] = useState<ExternalIntegrationDto[]>([]);

  // External Integration form state
  const [newIntName, setNewIntName] = useState<string>('');
  const [newIntUrl, setNewIntUrl] = useState<string>('');
  const [latestPlainApiKey, setLatestPlainApiKey] = useState<string | null>(null);

  // TimeBlock form state
  const [tbTarget, setTbTarget] = useState<string>('Toda a Unidade');
  const [tbReason, setTbReason] = useState<string>('Almoço');
  const [tbStart, setTbStart] = useState<string>('12:00');
  const [tbEnd, setTbEnd] = useState<string>('13:00');

  // Add Barber Modal state
  const [showAddBarberModal, setShowAddBarberModal] = useState<boolean>(false);
  const [barberMode, setBarberMode] = useState<'create' | 'invite'>('create');
  const [barberName, setBarberName] = useState<string>('');
  const [barberEmail, setBarberEmail] = useState<string>('');
  const [barberPassword, setBarberPassword] = useState<string>('');
  const [barberPhone, setBarberPhone] = useState<string>('');
  const [barberNif, setBarberNif] = useState<string>('');
  const [barberBench, setBarberBench] = useState<string>('Bancada #01');
  const [barberSpecialties, setBarberSpecialties] = useState<string>('Fade, Barba, Visagismo');
  const [barberCommission, setBarberCommission] = useState<string>('50');
  const [barberModalError, setBarberModalError] = useState<string | null>(null);
  const [barberInviteToken, setBarberInviteToken] = useState<string | null>(null);
  const [isSavingBarber, setIsSavingBarber] = useState<boolean>(false);

  // Add Service Modal state
  const [showAddServiceModal, setShowAddServiceModal] = useState<boolean>(false);
  const [srvName, setSrvName] = useState<string>('');
  const [srvDescription, setSrvDescription] = useState<string>('');
  const [srvDuration, setSrvDuration] = useState<string>('30');
  const [srvBuffer, setSrvBuffer] = useState<string>('5');
  const [srvPrice, setSrvPrice] = useState<string>('80');
  const [srvModalError, setSrvModalError] = useState<string | null>(null);
  const [isSavingService, setIsSavingService] = useState<boolean>(false);

  const loadStudioData = useCallback(async () => {
    if (!shopId) {
      setIsSyncing(false);
      return;
    }

    const [
      shopRes,
      barbersRes,
      servicesRes,
      tbRes,
      dashboardRes,
      appointmentsRes,
      integrationsRes,
    ] = await Promise.allSettled([
      fetchBarberShopByIdOnApi(shopId),
      fetchShopBarbers(shopId),
      fetchAllShopServicesOnApi(shopId),
      fetchShopTimeBlocksOnApi(shopId),
      tokenStorage.getToken() ? fetchBarberShopDashboardOnApi(shopId) : Promise.reject(),
      tokenStorage.getToken()
        ? fetchShopAppointmentsOnApi({ barberShopId: shopId, pageSize: 50 })
        : Promise.reject(),
      tokenStorage.getToken() ? fetchExternalIntegrationsOnApi(shopId) : Promise.reject(),
    ]);

    if (shopRes.status === 'fulfilled') {
      setShopDtoState(shopRes.value);
      setShopName(shopRes.value.name);
      setShopAddress(shopRes.value.address);
      setEditShopName(shopRes.value.name);
      setEditShopAddress(shopRes.value.address);
      setEditShopCity(shopRes.value.city || 'Lisboa');
      const nb =
        shopRes.value.neighborhood || extractNeighborhood(shopRes.value.address);
      const ct = shopRes.value.city || 'Lisboa';
      setShopNeighborhood(ct ? `${nb}, ${ct}` : nb);
    }

    const barberBenchById: Record<number, string> = {};
    const barberNameById: Record<number, string> = {};

    if (barbersRes.status === 'fulfilled') {
      const mappedBarbers = barbersRes.value.map((b, idx) => {
        const cfg = mapBarberDtoToConfig(b, idx);
        barberBenchById[b.id] = cfg.bench;
        barberNameById[b.id] = cfg.name;
        return cfg;
      });
      setBarbers(mappedBarbers);
    }

    if (servicesRes.status === 'fulfilled') {
      setServices(servicesRes.value.map(mapServiceDtoToConfig));
    }

    if (tbRes.status === 'fulfilled') {
      const mappedBlocks: B2BTimeBlock[] = tbRes.value.map((tb) => {
        const startD = new Date(tb.startDateTime);
        const endD = new Date(tb.endDateTime);
        const fmt = (d: Date) =>
          Number.isNaN(d.getTime())
            ? '12:00'
            : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        return {
          id: String(tb.id),
          numericId: tb.id,
          target: tb.isWholeShop
            ? 'Toda a Unidade'
            : (tb.barberId && barberNameById[tb.barberId]) || `Barbeiro #${tb.barberId}`,
          windowLabel: `${fmt(startD)}–${fmt(endD)}`,
          reason: tb.reason,
          recurringLabel: tb.isRecurring ? 'Recorrente' : 'Ativo',
        };
      });
      setTimeBlocks(mappedBlocks);
    }

    if (dashboardRes.status === 'fulfilled') {
      setDashboardMetrics(dashboardRes.value);
    }

    if (appointmentsRes.status === 'fulfilled') {
      const mappedRes = appointmentsRes.value.items.map((a, idx) =>
        mapApiAppointmentToReservation(a, idx, barberBenchById),
      );
      setReservations(mappedRes);
      setSelectedResId((curr) =>
        curr && mappedRes.some((r) => r.id === curr) ? curr : (mappedRes[0]?.id ?? null),
      );
    }

    if (integrationsRes.status === 'fulfilled') {
      setIntegrations(integrationsRes.value);
    }

    setIsSyncing(false);
  }, [shopId]);

  useEffect(() => {
    void loadStudioData();
  }, [loadStudioData]);

  const selectedRes =
    reservations.find((r) => r.id === selectedResId) ?? reservations[0] ?? null;

  async function handleSaveShopAddress(e: FormEvent) {
    e.preventDefault();
    if (!shopId || !shopDtoState) return;
    setIsSavingAddress(true);
    setAddressSaveMsg(null);

    try {
      const geo = await geocodePortugalAddress(editShopAddress.trim(), undefined, editShopCity.trim());
      const updatedDto: BarberShopDto = {
        ...shopDtoState,
        id: shopId,
        name: editShopName.trim() || shopDtoState.name,
        address: editShopAddress.trim(),
        neighborhood: geo.neighborhood || shopDtoState.neighborhood || 'Centro',
        city: editShopCity.trim() || geo.city || 'Lisboa',
        latitude: String(geo.lat),
        longitude: String(geo.lng),
      };

      await updateBarberShopOnApi(shopId, updatedDto);
      setShopDtoState(updatedDto);
      setShopName(updatedDto.name);
      setShopAddress(updatedDto.address);
      setShopNeighborhood(`${updatedDto.neighborhood}, ${updatedDto.city}`);
      setAddressSaveMsg(
        `Morada atualizada e georreferenciada no mapa (${geo.lat.toFixed(4)}, ${geo.lng.toFixed(4)})!`,
      );
    } catch (err) {
      setAddressSaveMsg(
        err instanceof ApiError ? err.message : 'Não foi possível atualizar a morada.',
      );
    } finally {
      setIsSavingAddress(false);
    }
  }

  function openAddBarberModal() {
    setBarberModalError(null);
    setBarberInviteToken(null);
    setBarberName('');
    setBarberEmail('');
    setBarberPassword('');
    setBarberPhone('');
    setBarberNif('');
    setBarberBench(`Bancada #0${barbers.length + 1}`);
    setBarberSpecialties('Fade, Barba, Visagismo');
    setBarberCommission('50');
    setShowAddBarberModal(true);
  }

  async function handleSaveBarber(e: FormEvent) {
    e.preventDefault();
    if (!shopId) {
      setBarberModalError('Sua conta não possui uma barbearia vinculada.');
      return;
    }

    setBarberModalError(null);
    setIsSavingBarber(true);

    const specialties = barberSpecialties
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const commission = Number(barberCommission) || 50;
    const safeNif = (barberNif.replace(/\D/g, '') || '000000000').slice(0, 9).padEnd(9, '0');
    const safePhone = barberPhone.trim().slice(0, 15) || '11999999999';
    const safeAddress = (shopAddress || 'Endereço da Barbearia').slice(0, 100);

    try {
      if (barberMode === 'create') {
        const created = await createBarberOnApi({
          name: barberName.trim(),
          email: barberEmail.trim(),
          password: barberPassword,
          phoneNumber: safePhone,
          nif: safeNif,
          address: safeAddress,
          bench: barberBench.trim() || `Bancada #0${barbers.length + 1}`,
          specialties,
          commissionPercentage: commission,
          isOnline: true,
          barberShopId: shopId,
        });

        setBarbers((prev) => [...prev, mapBarberDtoToConfig(created, prev.length)]);
        setShowAddBarberModal(false);
      } else {
        const invited = await inviteBarberOnApi({
          name: barberName.trim(),
          email: barberEmail.trim(),
          phoneNumber: safePhone,
          nif: safeNif,
          address: safeAddress,
          bench: barberBench.trim() || `Bancada #0${barbers.length + 1}`,
          specialties,
          commissionPercentage: commission,
          barberShopId: shopId,
        });

        setBarberInviteToken(invited.inviteToken);
        await loadStudioData();
      }
    } catch (err) {
      setBarberModalError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível cadastrar o barbeiro. Verifique os dados informados.',
      );
    } finally {
      setIsSavingBarber(false);
    }
  }

  async function handleDeleteBarber(barberId: number) {
    try {
      await deleteBarberOnApi(barberId);
      setBarbers((prev) => prev.filter((b) => b.numericId !== barberId));
    } catch {
      // ignore error
    }
  }

  function openAddServiceModal() {
    setSrvModalError(null);
    setSrvName('');
    setSrvDescription('');
    setSrvDuration('30');
    setSrvBuffer('5');
    setSrvPrice('80');
    setShowAddServiceModal(true);
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    if (!shopId) {
      setSrvModalError('Sua conta não possui uma barbearia vinculada.');
      return;
    }

    setSrvModalError(null);
    setIsSavingService(true);

    try {
      const created = await createServiceOnApi({
        name: srvName.trim(),
        description:
          srvDescription.trim() || 'Atendimento realizado com precisão e produtos selecionados.',
        duration: Math.max(5, Number(srvDuration) || 30),
        bufferMinutes: Math.max(0, Number(srvBuffer) || 0),
        price: Math.max(1, Number(srvPrice.replace(',', '.')) || 80),
        isActive: true,
        barberShopId: shopId,
      });

      setServices((prev) => [...prev, mapServiceDtoToConfig(created)]);
      setShowAddServiceModal(false);
    } catch (err) {
      setSrvModalError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível criar o serviço. Verifique os campos.',
      );
    } finally {
      setIsSavingService(false);
    }
  }

  async function handleDeleteService(serviceId: number) {
    try {
      await deleteServiceOnApi(serviceId);
      setServices((prev) => prev.filter((s) => s.numericId !== serviceId));
    } catch {
      // ignore error
    }
  }

  async function handleValidateCheckin(id: string) {
    const target = reservations.find((r) => r.id === id);
    if (!target) return;
    try {
      await checkInAppointmentOnApi(target.numericId, target.code);
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'in_chair' } : r)),
      );
      setInspectorActionMsg('Check-in QR validado! Cliente encaminhado para a cadeira.');
    } catch (err) {
      setInspectorActionMsg(
        err instanceof ApiError ? err.message : 'Erro ao validar check-in.',
      );
    }
  }

  async function handleCompleteReservation(id: string) {
    const target = reservations.find((r) => r.id === id);
    if (!target) return;
    try {
      await completeAppointmentOnApi(target.numericId);
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'completed' } : r)),
      );
      setInspectorActionMsg('Atendimento marcado como concluído.');
    } catch (err) {
      setInspectorActionMsg(
        err instanceof ApiError ? err.message : 'Erro ao finalizar atendimento.',
      );
    }
  }

  async function toggleBarberOnline(id: string) {
    const target = barbers.find((b) => b.id === id);
    if (!target) return;
    const nextOnline = !target.online;

    setBarbers((prev) => prev.map((b) => (b.id === id ? { ...b, online: nextOnline } : b)));
    try {
      await setBarberOnlineStatusOnApi(target.numericId, nextOnline);
    } catch {
      setBarbers((prev) => prev.map((b) => (b.id === id ? { ...b, online: !nextOnline } : b)));
    }
  }

  async function toggleServiceActive(id: string) {
    const target = services.find((s) => s.id === id);
    if (!target) return;
    const nextActive = !target.active;

    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, active: nextActive } : s)));
    try {
      await updateServiceOnApi(target.numericId, {
        ...target.rawDto,
        isActive: nextActive,
      });
    } catch {
      setServices((prev) => prev.map((s) => (s.id === id ? { ...s, active: !nextActive } : s)));
    }
  }

  async function handleAddTimeBlock(e: FormEvent) {
    e.preventDefault();
    if (!shopId) return;

    const targetName = tbTarget.split('(')[0].trim();
    const matchedBarber = barbers.find((b) => b.name === targetName);
    const isWholeShop = tbTarget === 'Toda a Unidade';
    const todayIso = getTodayDateParam();

    try {
      const created = await createTimeBlockOnApi({
        barberId: isWholeShop ? null : (matchedBarber?.numericId ?? null),
        barberShopId: shopId,
        startDateTime: `${todayIso}T${tbStart}:00Z`,
        endDateTime: `${todayIso}T${tbEnd}:00Z`,
        reason: tbReason,
        isRecurring: false,
      });

      const newBlock: B2BTimeBlock = {
        id: String(created.id),
        numericId: created.id,
        target: isWholeShop ? 'Toda a Unidade' : targetName,
        windowLabel: `${tbStart}–${tbEnd}`,
        reason: tbReason,
        recurringLabel: 'Ativo',
      };
      setTimeBlocks((prev) => [newBlock, ...prev]);
    } catch {
      // ignore error
    }
  }

  async function handleRemoveTimeBlock(id: string) {
    const target = timeBlocks.find((b) => b.id === id);
    if (!target) return;
    try {
      await deleteTimeBlockOnApi(target.numericId);
      setTimeBlocks((prev) => prev.filter((b) => b.id !== id));
    } catch {
      // ignore error
    }
  }

  async function handleCreateIntegration(e: FormEvent) {
    e.preventDefault();
    if (!newIntName.trim() || !shopId) return;

    try {
      const created = await createExternalIntegrationOnApi({
        barberShopId: shopId,
        name: newIntName.trim(),
        provider: 'CustomWebhook',
        webhookUrl: newIntUrl.trim() || undefined,
        notifyOnAppointmentCreated: true,
        notifyOnAppointmentCancelled: true,
        notifyOnAppointmentCheckedIn: true,
        syncExternalAvailability: true,
      });
      setIntegrations((prev) => [created, ...prev]);
      setNewIntName('');
      setNewIntUrl('');
      if (created.plainTextApiKey) {
        setLatestPlainApiKey(created.plainTextApiKey);
      }
    } catch {
      // ignore error
    }
  }

  async function handleRotateIntegrationKey(id: number) {
    try {
      const rotated = await rotateExternalIntegrationKeyOnApi(id);
      setIntegrations((prev) => prev.map((item) => (item.id === id ? rotated : item)));
      if (rotated.plainTextApiKey) {
        setLatestPlainApiKey(rotated.plainTextApiKey);
      }
    } catch {
      // ignore error
    }
  }

  async function handleDeleteIntegration(id: number) {
    try {
      await deleteExternalIntegrationOnApi(id);
      setIntegrations((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // ignore error
    }
  }

  const occupancyDisplay = `${Math.round(dashboardMetrics?.occupancyTodayPercentage ?? 0)}%`;
  const revenueValue =
    dashboardMetrics?.estimatedRevenue ?? dashboardMetrics?.totalRevenue ?? 0;
  const revenueDisplay = `R$ ${revenueValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const inChairCount =
    dashboardMetrics?.inChairNowCount ??
    reservations.filter((r) => r.status === 'in_chair').length;
  const inChairDisplay = `${inChairCount} ${inChairCount === 1 ? 'cliente' : 'clientes'}`;
  const nextCheckInTime = dashboardMetrics?.nextCheckIn?.startTime || '—';
  const nextCheckInSub = dashboardMetrics?.nextCheckIn
    ? `${dashboardMetrics.nextCheckIn.customerName} • ${dashboardMetrics.nextCheckIn.barberName}`
    : 'Nenhum check-in pendente';

  const [todayFormatted] = useState(() =>
    new Date().toLocaleDateString('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top Bar */}
      <header className="w-full bg-surface-paper border-b border-outline px-6 py-3 flex flex-wrap items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-1.5 font-headline font-semibold text-xl text-primary tracking-tight"
          >
            <span>Clipper</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
            <span className="text-xs font-medium text-on-surface-variant ml-1">Estúdio</span>
          </Link>

          <div className="hidden sm:flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-xl border border-outline text-xs">
            <span className="w-2 h-2 rounded-full bg-live animate-pulse" />
            <span className="font-medium text-primary">{shopName}</span>
            {shopNeighborhood && (
              <span className="text-on-surface-variant">({shopNeighborhood})</span>
            )}
            {isSyncing && <RefreshCw className="w-3 h-3 text-accent animate-spin ml-1" />}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {shopId && (
            <Link
              to={`/barbearia/${shopId}`}
              className="px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline hover:bg-surface-container text-xs font-medium text-on-surface transition-colors"
            >
              Ver página pública
            </Link>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="px-3.5 py-2 rounded-xl bg-primary text-white hover:bg-primary/90 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Sidebar */}
        <aside className="w-full lg:w-64 bg-surface-paper border-b lg:border-b-0 lg:border-r border-outline flex flex-col justify-between shrink-0 p-4 gap-6">
          <div className="space-y-6">
            <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline">
              <div className="text-[11px] font-medium text-on-surface-variant">
                Gestão • {user?.fullName ?? 'Proprietário'}
              </div>
              <div className="font-headline font-semibold text-sm text-primary mt-0.5">
                {shopName}
              </div>
              <div className="text-xs text-on-surface-variant mt-0.5">
                {barbers.length} {barbers.length === 1 ? 'profissional' : 'profissionais'}
                {shopNeighborhood ? ` • ${shopNeighborhood}` : ''}
              </div>
            </div>

            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'schedule'
                    ? 'bg-primary text-white'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <span>Agenda ao vivo</span>
                <span className="w-2 h-2 rounded-full bg-live" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('team')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'team'
                    ? 'bg-primary text-white'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <span>Equipe &amp; Serviços</span>
                <span className="text-[11px] opacity-75">{barbers.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('team')}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors cursor-pointer"
              >
                <span>Bloqueios &amp; API</span>
                <span className="text-[11px] font-semibold text-accent">{timeBlocks.length}</span>
              </button>
            </nav>

            <div className="pt-2 border-t border-outline space-y-2">
              <button
                type="button"
                onClick={openAddBarberModal}
                className="w-full py-2.5 px-3 rounded-xl bg-accent hover:opacity-90 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-opacity"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Adicionar barbeiro</span>
              </button>
              <button
                type="button"
                onClick={openAddServiceModal}
                className="w-full py-2 px-3 rounded-xl bg-surface-container-low border border-outline hover:bg-surface-container text-on-surface text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo serviço</span>
              </button>
            </div>
          </div>

          <div className="hidden lg:block p-3.5 rounded-xl bg-surface-container-low border border-outline space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Visível no mapa</span>
              <span className="text-live font-medium">● Online</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Cadeiras ativas</span>
              <span className="font-semibold text-primary">
                {barbers.filter((b) => b.online).length}/{barbers.length}
              </span>
            </div>
          </div>
        </aside>

        {/* Workspace */}
        {activeTab === 'schedule' ? (
          <main className="flex-1 flex flex-col overflow-y-auto p-6 space-y-6">
            {/* Command Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center bg-surface-paper border border-outline rounded-xl overflow-hidden">
                  <button
                    type="button"
                    className="p-2 hover:bg-surface-container-low border-r border-outline cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="px-4 py-1.5 text-xs font-medium text-primary">
                    Hoje • {todayFormatted}
                  </div>
                  <button
                    type="button"
                    className="p-2 hover:bg-surface-container-low border-l border-outline cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex bg-surface-container-low border border-outline rounded-xl p-1">
                  {(['Dia', 'Semana', 'Lista'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setViewMode(mode)}
                      className={`relative px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        viewMode === mode
                          ? 'text-primary'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {viewMode === mode && (
                        <motion.span
                          layoutId="b2b-view-mode"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-surface-paper shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{mode}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openAddBarberModal}
                  className="px-4 py-2 rounded-xl border border-outline bg-surface-paper hover:bg-surface-container-low text-xs font-medium text-on-surface flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-accent" />
                  <span>+ Barbeiro</span>
                </button>
                <button
                  type="button"
                  onClick={openAddServiceModal}
                  className="px-4 py-2 rounded-xl border border-outline bg-surface-paper hover:bg-surface-container-low text-xs font-medium text-on-surface flex items-center gap-1.5 cursor-pointer"
                >
                  <Scissors className="w-3.5 h-3.5 text-accent" />
                  <span>+ Serviço</span>
                </button>
                {shopId && (
                  <Link
                    to={`/barbearia/${shopId}`}
                    className="px-4 py-2 rounded-xl bg-accent text-white hover:opacity-90 text-xs font-medium transition-opacity"
                  >
                    + Agendamento manual
                  </Link>
                )}
              </div>
            </div>

            {/* KPI Cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-surface-paper border border-outline rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-on-surface-variant">Ocupação hoje</span>
                <div className="font-headline font-semibold text-2xl text-primary mt-1">
                  {occupancyDisplay}
                </div>
                <span className="text-xs text-live font-medium">
                  {dashboardMetrics?.totalAppointments ?? reservations.length} agendamento(s)
                </span>
              </div>

              <div className="bg-surface-paper border border-outline rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-on-surface-variant">Faturamento previsto</span>
                <div className="font-headline font-semibold text-2xl text-primary mt-1">
                  {revenueDisplay}
                </div>
                <span className="text-xs text-on-surface-variant">
                  {dashboardMetrics?.completedAppointments ?? 0} concluído(s)
                </span>
              </div>

              <div className="bg-surface-paper border border-outline rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-on-surface-variant">Em atendimento</span>
                <div className="font-headline font-semibold text-2xl text-primary mt-1">
                  {inChairDisplay}
                </div>
                <span className="text-xs text-on-surface-variant">
                  {barbers.filter((b) => b.online).length} cadeira(s) online
                </span>
              </div>

              <div className="bg-surface-paper border border-accent/40 rounded-2xl p-4 shadow-xs">
                <span className="text-xs text-accent font-medium">Próximo check-in</span>
                <div className="font-headline font-semibold text-2xl text-primary mt-1">
                  {nextCheckInTime}
                </div>
                <span className="text-xs text-on-surface-variant truncate block">
                  {nextCheckInSub}
                </span>
              </div>
            </section>

            {/* Onboarding Empty State if barbers or services are empty */}
            {barbers.length === 0 ? (
              <div className="bg-surface-paper border border-outline rounded-2xl p-10 text-center max-w-2xl mx-auto my-6 space-y-5 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
                <div className="w-12 h-12 rounded-2xl bg-surface-container-low border border-outline flex items-center justify-center mx-auto text-accent">
                  <Users className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-accent uppercase tracking-wider">
                    Bem-vindo ao Painel do Estúdio
                  </span>
                  <h2 className="font-headline font-semibold text-2xl text-primary">
                    Comece adicionando sua equipe e serviços
                  </h2>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Sua barbearia <strong>{shopName}</strong> já está criada. Cadastre o primeiro
                    barbeiro e os serviços do catálogo para liberar sua grade de horários no Radar
                    Ao Vivo.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={openAddBarberModal}
                    className="px-5 py-3 rounded-xl bg-accent hover:opacity-90 text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-opacity"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Adicionar primeiro barbeiro</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAddServiceModal}
                    className="px-5 py-3 rounded-xl bg-surface-container-low border border-outline hover:bg-surface-container text-on-surface text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Scissors className="w-4 h-4" />
                    <span>Cadastrar serviço</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Timeline + Inspector */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Timeline */}
                <div className="lg:col-span-8 bg-surface-paper border border-outline rounded-2xl overflow-hidden shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)] overflow-x-auto">
                  <div className="border-b border-outline flex min-w-[640px]">
                    <div className="w-16 shrink-0 border-r border-outline bg-surface-container-low flex items-center justify-center p-2 text-[11px] font-medium text-on-surface-variant">
                      Bancadas
                    </div>
                    <div
                      className="flex-1 grid divide-x divide-outline"
                      style={{
                        gridTemplateColumns: `repeat(${Math.max(1, barbers.length)}, minmax(150px, 1fr))`,
                      }}
                    >
                      {barbers.map((b) => (
                        <div key={b.id} className="p-3 bg-surface-paper">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-medium text-on-surface-variant">
                              {b.bench}
                            </span>
                            <span
                              className={`w-2 h-2 rounded-full ${b.online ? 'bg-live' : 'bg-slate-300'}`}
                            />
                          </div>
                          <div className="font-headline font-semibold text-sm text-primary truncate mt-0.5">
                            {b.name}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="relative flex min-w-[640px]">
                    <div className="w-16 shrink-0 border-r border-outline bg-surface-container-low flex flex-col text-xs font-medium text-on-surface-variant">
                      {['09:00', '11:00', '14:00', '16:00', '18:00'].map((h) => (
                        <div key={h} className="h-24 p-2.5 border-b border-outline last:border-b-0">
                          {h}
                        </div>
                      ))}
                    </div>

                    <div
                      className="flex-1 grid divide-x divide-outline relative"
                      style={{
                        gridTemplateColumns: `repeat(${Math.max(1, barbers.length)}, minmax(150px, 1fr))`,
                      }}
                    >
                      {barbers.map((barber) => {
                        const benchRes = reservations.filter(
                          (r) =>
                            r.barberId === barber.numericId ||
                            r.bench === barber.bench ||
                            r.barberName === barber.name,
                        );
                        return (
                          <div key={barber.id} className="p-2.5 space-y-2.5 min-h-[380px]">
                            {benchRes.length === 0 ? (
                              <div className="h-full min-h-[160px] rounded-xl border border-dashed border-outline flex flex-col items-center justify-center p-4 text-center text-xs text-on-surface-variant">
                                <span>Sem agendamentos</span>
                                <span className="text-[11px] opacity-75 mt-0.5">
                                  Horários livres
                                </span>
                              </div>
                            ) : (
                              benchRes.map((res) => {
                                const isSelected = res.id === selectedRes?.id;
                                return (
                                  <button
                                    key={res.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedResId(res.id);
                                      setInspectorActionMsg(null);
                                    }}
                                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                                      isSelected
                                        ? 'border-accent bg-accent/5 shadow-xs'
                                        : res.status === 'in_chair'
                                          ? 'border-primary bg-primary text-white'
                                          : res.status === 'completed'
                                            ? 'border-outline bg-surface-container-low opacity-70'
                                            : 'border-outline bg-surface-paper hover:border-primary/40'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between text-[11px] opacity-80">
                                      <span>{res.timeRange}</span>
                                      <span>
                                        {res.status === 'in_chair'
                                          ? 'Na cadeira'
                                          : res.status === 'completed'
                                            ? 'Concluído'
                                            : res.code}
                                      </span>
                                    </div>
                                    <div className="font-headline font-semibold text-xs mt-1">
                                      {res.clientName}
                                    </div>
                                    <div className="text-[11px] opacity-80 mt-0.5 truncate">
                                      {res.services}
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Inspector */}
                <aside className="lg:col-span-4 bg-surface-paper border border-outline rounded-2xl p-6 shadow-[0_4px_20px_-2px_rgba(25,31,40,0.04)]">
                  <AnimatePresence mode="wait">
                    {selectedRes ? (
                      <motion.div
                        key={selectedRes.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                        className="space-y-5"
                      >
                        <div className="space-y-1 pb-4 border-b border-outline">
                          <span className="text-xs font-mono text-accent font-semibold">
                            {selectedRes.code}
                          </span>
                          <h2 className="font-headline font-semibold text-xl text-primary">
                            {selectedRes.clientName}
                          </h2>
                          <p className="text-xs text-on-surface-variant">
                            {selectedRes.visitsLabel}
                          </p>
                        </div>

                        <div className="space-y-2.5 text-xs pb-4 border-b border-outline">
                          <div className="flex justify-between">
                            <span className="text-on-surface-variant">Profissional</span>
                            <span className="font-medium text-on-surface">
                              {selectedRes.barberName}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-on-surface-variant">Horário</span>
                            <span className="font-medium text-on-surface">
                              {selectedRes.timeRange}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-on-surface-variant">Serviços</span>
                            <span className="font-medium text-on-surface text-right">
                              {selectedRes.services}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-on-surface-variant">Valor</span>
                            <span className="font-medium text-on-surface">
                              R$ {selectedRes.price},00 ({selectedRes.paymentNote})
                            </span>
                          </div>
                        </div>

                        {selectedRes.clientNote && (
                          <div className="p-3.5 rounded-xl bg-surface-container-low text-xs">
                            <span className="font-medium text-primary block mb-1">
                              Nota do cliente
                            </span>
                            <span className="text-on-surface-variant">
                              &quot;{selectedRes.clientNote}&quot;
                            </span>
                          </div>
                        )}

                        {(() => {
                          const refImgs = getReferenceImagesForCode(selectedRes.code);
                          if (refImgs.length === 0) return null;
                          return (
                            <div className="p-3.5 rounded-xl bg-surface-container-low text-xs space-y-2">
                              <span className="font-medium text-primary block">
                                Fotos de referência ({refImgs.length})
                              </span>
                              <div className="grid grid-cols-3 gap-2">
                                {refImgs.map((img) => (
                                  <img
                                    key={img.id}
                                    src={img.dataUrl}
                                    alt={img.name}
                                    className="w-full aspect-square object-cover rounded-lg border border-outline"
                                  />
                                ))}
                              </div>
                            </div>
                          );
                        })()}

                        {inspectorActionMsg && (
                          <div className="p-3 rounded-xl bg-live/10 text-live text-xs font-medium flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{inspectorActionMsg}</span>
                          </div>
                        )}

                        <div className="space-y-2.5">
                          <button
                            type="button"
                            onClick={() => void handleValidateCheckin(selectedRes.id)}
                            className="w-full py-3 px-4 rounded-xl bg-accent hover:opacity-90 text-white text-xs font-medium transition-opacity cursor-pointer"
                          >
                            Validar check-in (QR)
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCompleteReservation(selectedRes.id)}
                            className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-colors cursor-pointer"
                          >
                            Finalizar atendimento
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="empty-inspector"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="py-12 text-center space-y-3"
                      >
                        <div className="w-10 h-10 rounded-xl bg-surface-container-low border border-outline flex items-center justify-center mx-auto text-on-surface-variant">
                          <Calendar className="w-5 h-5" />
                        </div>
                        <div className="font-headline font-semibold text-base text-primary">
                          Nenhuma reserva selecionada
                        </div>
                        <p className="text-xs text-on-surface-variant max-w-xs mx-auto leading-relaxed">
                          Assim que clientes reservarem horários na sua barbearia, clique no card
                          do agendamento para validar o QR Code ou ver notas e fotos de referência.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </aside>
              </div>
            )}
          </main>
        ) : (
          /* TAB 2: EQUIPE, SERVIÇOS, BLOQUEIOS & INTEGRAÇÕES */
          <main className="flex-1 p-6 space-y-6 overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-accent uppercase tracking-wider">
                  Configurações do estúdio
                </span>
                <h1 className="font-headline font-semibold text-2xl text-primary">
                  Equipe, Serviços, Bloqueios &amp; Integração
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium cursor-pointer"
              >
                ← Voltar para agenda ao vivo
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-8 space-y-6">
                {/* Shop Address & Geolocation on Map */}
                <form
                  onSubmit={(e) => void handleSaveShopAddress(e)}
                  className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-accent" />
                      <h2 className="font-headline font-semibold text-lg text-primary">
                        Morada da Barbearia &amp; Pino no Mapa (Portugal)
                      </h2>
                    </div>
                    {shopDtoState?.latitude && shopDtoState?.longitude && (
                      <span className="text-[11px] font-mono text-live bg-live/10 px-2.5 py-1 rounded-full">
                        GPS: {Number(shopDtoState.latitude).toFixed(4)},{' '}
                        {Number(shopDtoState.longitude).toFixed(4)}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                    <label className="sm:col-span-4 flex flex-col gap-1">
                      <span className="font-medium text-on-surface-variant">Nome do estúdio</span>
                      <input
                        type="text"
                        required
                        value={editShopName}
                        onChange={(e) => setEditShopName(e.target.value)}
                        className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                      />
                    </label>
                    <label className="sm:col-span-5 flex flex-col gap-1">
                      <span className="font-medium text-on-surface-variant">
                        Morada completa (Rua, número, freguesia)
                      </span>
                      <input
                        type="text"
                        required
                        value={editShopAddress}
                        onChange={(e) => setEditShopAddress(e.target.value)}
                        placeholder="Ex: Avenida da Liberdade 144, Lisboa"
                        className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                      />
                    </label>
                    <label className="sm:col-span-3 flex flex-col gap-1">
                      <span className="font-medium text-on-surface-variant">Cidade</span>
                      <input
                        type="text"
                        required
                        value={editShopCity}
                        onChange={(e) => setEditShopCity(e.target.value)}
                        placeholder="Lisboa, Porto..."
                        className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-on-surface-variant">
                      Ao guardar, a morada é geocodificada automaticamente para posicionar o pino
                      no Mapa da Home e no Radar ao Vivo.
                    </span>
                    <button
                      type="submit"
                      disabled={isSavingAddress}
                      className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-60 text-white text-xs font-medium cursor-pointer transition-colors"
                    >
                      {isSavingAddress ? 'A atualizar mapa...' : 'Guardar morada no mapa'}
                    </button>
                  </div>

                  {addressSaveMsg && (
                    <div className="p-3 rounded-xl bg-live/10 border border-live/30 text-live text-xs font-medium">
                      {addressSaveMsg}
                    </div>
                  )}
                </form>

                {/* Barbers */}
                <div className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-headline font-semibold text-lg text-primary">
                      Equipe &amp; Bancadas ({barbers.length})
                    </h2>
                    <button
                      type="button"
                      onClick={openAddBarberModal}
                      className="px-3.5 py-2 rounded-xl bg-accent hover:opacity-90 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-opacity"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>+ Adicionar barbeiro</span>
                    </button>
                  </div>

                  {barbers.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-outline p-8 text-center space-y-3">
                      <p className="text-xs text-on-surface-variant">
                        Nenhum barbeiro cadastrado nesta unidade ainda.
                      </p>
                      <button
                        type="button"
                        onClick={openAddBarberModal}
                        className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-medium cursor-pointer"
                      >
                        Cadastrar primeiro barbeiro
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {barbers.map((b) => (
                        <div
                          key={b.id}
                          className="border border-outline rounded-xl p-4 bg-surface-container-low/50 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[11px] text-on-surface-variant">{b.bench}</span>
                              <h3 className="font-headline font-semibold text-base text-primary">
                                {b.name}
                              </h3>
                              <div className="text-xs text-on-surface-variant">{b.email}</div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void toggleBarberOnline(b.id)}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                                  b.online
                                    ? 'bg-live/10 text-live'
                                    : 'bg-surface-container text-on-surface-variant'
                                }`}
                              >
                                {b.online ? '● Online' : 'Em pausa'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteBarber(b.numericId)}
                                title="Remover barbeiro"
                                className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-accent cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="text-xs text-on-surface-variant space-y-1">
                            <div className="font-medium text-on-surface">
                              ★ {b.rating} • {b.commission}
                            </div>
                            {b.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {b.tags.map((t) => (
                                  <span
                                    key={t}
                                    className="px-2 py-0.5 rounded-md bg-surface-paper border border-outline text-[11px]"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Services */}
                <div className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-headline font-semibold text-lg text-primary">
                      Catálogo de serviços ({services.length})
                    </h2>
                    <button
                      type="button"
                      onClick={openAddServiceModal}
                      className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Novo serviço</span>
                    </button>
                  </div>

                  {services.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-outline p-8 text-center space-y-3">
                      <p className="text-xs text-on-surface-variant">
                        Nenhum serviço cadastrado no catálogo da sua barbearia.
                      </p>
                      <button
                        type="button"
                        onClick={openAddServiceModal}
                        className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-medium cursor-pointer"
                      >
                        Adicionar primeiro serviço
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-outline text-on-surface-variant">
                            <th className="py-2.5 px-3 font-medium">Serviço</th>
                            <th className="py-2.5 px-3 font-medium">Duração</th>
                            <th className="py-2.5 px-3 font-medium">Intervalo</th>
                            <th className="py-2.5 px-3 font-medium">Preço</th>
                            <th className="py-2.5 px-3 font-medium">Status</th>
                            <th className="py-2.5 px-3 text-right font-medium">Ação</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline">
                          {services.map((srv) => (
                            <tr key={srv.id}>
                              <td className="py-3 px-3 font-medium text-primary">{srv.name}</td>
                              <td className="py-3 px-3 text-on-surface-variant">{srv.duration}</td>
                              <td className="py-3 px-3 text-on-surface-variant">{srv.buffer}</td>
                              <td className="py-3 px-3 font-medium">{srv.price}</td>
                              <td className="py-3 px-3">
                                <button
                                  type="button"
                                  onClick={() => void toggleServiceActive(srv.id)}
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium cursor-pointer ${
                                    srv.active
                                      ? 'bg-live/10 text-live'
                                      : 'bg-surface-container text-on-surface-variant'
                                  }`}
                                >
                                  {srv.active ? 'Ativo' : 'Inativo'}
                                </button>
                              </td>
                              <td className="py-3 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteService(srv.numericId)}
                                  title="Remover serviço"
                                  className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-accent cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* External Integrations (/api/ExternalIntegration) */}
                <div className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Webhook className="w-4 h-4 text-accent" />
                      <h2 className="font-headline font-semibold text-lg text-primary">
                        Integração com Plataforma Externa (Webhooks &amp; API)
                      </h2>
                    </div>
                    <span className="text-xs text-on-surface-variant">
                      Opcional • Sincronia bidirecional
                    </span>
                  </div>

                  <form
                    onSubmit={(e) => void handleCreateIntegration(e)}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs"
                  >
                    <input
                      type="text"
                      value={newIntName}
                      onChange={(e) => setNewIntName(e.target.value)}
                      placeholder="Nome da integração (ex: Trinks, Booksy, ERP)"
                      className="sm:col-span-4 border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                    <input
                      type="url"
                      value={newIntUrl}
                      onChange={(e) => setNewIntUrl(e.target.value)}
                      placeholder="https://api.suaagenda.com/webhooks/clipper"
                      className="sm:col-span-5 border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-3 py-2.5 px-4 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 cursor-pointer transition-colors"
                    >
                      + Conectar API
                    </button>
                  </form>

                  {latestPlainApiKey && (
                    <div className="p-3.5 rounded-xl bg-live/10 border border-live/30 text-xs flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-live block">
                          Chave de API gerada (copie agora):
                        </span>
                        <code className="font-mono text-primary">{latestPlainApiKey}</code>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLatestPlainApiKey(null)}
                        className="text-on-surface-variant hover:text-on-surface underline cursor-pointer"
                      >
                        Ocultar
                      </button>
                    </div>
                  )}

                  {integrations.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      {integrations.map((intItem) => (
                        <div
                          key={intItem.id}
                          className="border border-outline rounded-xl p-3.5 bg-surface-container-low/50 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-primary">
                              {intItem.name}{' '}
                              <span className="font-mono text-[11px] text-accent">
                                ({intItem.apiKeyPrefix}•••)
                              </span>
                            </div>
                            <div className="text-on-surface-variant truncate max-w-md mt-0.5">
                              {intItem.webhookUrl || 'Sincronia via API REST'}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleRotateIntegrationKey(intItem.id)}
                              className="px-2.5 py-1.5 rounded-lg border border-outline bg-surface-paper hover:bg-surface-container text-on-surface inline-flex items-center gap-1 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-accent" />
                              <span>Rotacionar chave</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteIntegration(intItem.id)}
                              className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-accent cursor-pointer"
                              title="Remover integração"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: TimeBlocks */}
              <div className="xl:col-span-4 space-y-6">
                <form
                  onSubmit={(e) => void handleAddTimeBlock(e)}
                  className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-4 shadow-xs"
                >
                  <h2 className="font-headline font-semibold text-lg text-primary">
                    Criar bloqueio de horário
                  </h2>

                  <div className="space-y-4 text-xs">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-medium text-on-surface-variant">
                        Profissional ou unidade
                      </span>
                      <select
                        value={tbTarget}
                        onChange={(e) => setTbTarget(e.target.value)}
                        className="border border-outline rounded-xl p-2.5 bg-surface-container-low/60 font-medium text-on-surface"
                      >
                        <option value="Toda a Unidade">Toda a Unidade</option>
                        {barbers.map((b) => (
                          <option key={b.id} value={`${b.name} (${b.bench})`}>
                            {b.name} ({b.bench})
                          </option>
                        ))}
                      </select>
                    </label>

                    <div>
                      <span className="font-medium text-on-surface-variant block mb-1.5">
                        Motivo
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['Almoço', 'Folga', 'Manutenção', 'Treinamento'].map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => setTbReason(reason)}
                            className={`py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                              tbReason === reason
                                ? 'bg-primary text-white border-primary'
                                : 'bg-surface-container-low border-outline hover:bg-surface-container'
                            }`}
                          >
                            {reason}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1">
                        <span className="font-medium text-on-surface-variant">Início</span>
                        <input
                          type="time"
                          value={tbStart}
                          onChange={(e) => setTbStart(e.target.value)}
                          className="border border-outline rounded-xl p-2 bg-surface-container-low/60 font-medium"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-medium text-on-surface-variant">Fim</span>
                        <input
                          type="time"
                          value={tbEnd}
                          onChange={(e) => setTbEnd(e.target.value)}
                          className="border border-outline rounded-xl p-2 bg-surface-container-low/60 font-medium"
                        />
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-accent hover:opacity-90 text-white font-medium cursor-pointer transition-opacity"
                    >
                      Aplicar bloqueio na agenda
                    </button>
                  </div>
                </form>

                <div className="bg-surface-paper border border-outline rounded-2xl p-6 space-y-3 shadow-xs">
                  <div className="font-headline font-semibold text-sm text-primary">
                    Bloqueios ativos ({timeBlocks.length})
                  </div>
                  {timeBlocks.length === 0 ? (
                    <p className="text-xs text-on-surface-variant">
                      Nenhum bloqueio de horário ativo.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {timeBlocks.map((tb) => (
                        <div
                          key={tb.id}
                          className="border border-outline rounded-xl p-3 bg-surface-container-low/60 flex items-start justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-medium text-primary">
                              {tb.target} • {tb.windowLabel}
                            </div>
                            <div className="text-[11px] text-accent font-medium mt-0.5">
                              {tb.reason} • {tb.recurringLabel}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleRemoveTimeBlock(tb.id)}
                            title="Remover bloqueio"
                            className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-accent cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>
        )}
      </div>

      {/* MODAL: ADICIONAR BARBEIRO */}
      <AnimatePresence>
        {showAddBarberModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setShowAddBarberModal(false)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-surface-paper border border-outline rounded-2xl shadow-xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                    Equipe do estúdio
                  </span>
                  <h2 className="font-headline font-semibold text-xl text-primary">
                    Adicionar barbeiro à barbearia
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddBarberModal(false)}
                  className="p-1.5 rounded-lg hover:bg-surface-container-low cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-container-low border border-outline text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setBarberMode('create');
                    setBarberInviteToken(null);
                  }}
                  className={`py-2 rounded-lg font-medium cursor-pointer transition-colors ${
                    barberMode === 'create'
                      ? 'bg-surface-paper text-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Cadastrar com senha
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBarberMode('invite');
                    setBarberInviteToken(null);
                  }}
                  className={`py-2 rounded-lg font-medium cursor-pointer transition-colors ${
                    barberMode === 'invite'
                      ? 'bg-surface-paper text-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Gerar convite
                </button>
              </div>

              <form onSubmit={(e) => void handleSaveBarber(e)} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">Nome do barbeiro *</span>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={barberName}
                      onChange={(e) => setBarberName(e.target.value)}
                      placeholder="Ex: Mestre Diego R."
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">Bancada *</span>
                    <input
                      type="text"
                      required
                      value={barberBench}
                      onChange={(e) => setBarberBench(e.target.value)}
                      placeholder="Ex: Bancada #01"
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">E-mail *</span>
                    <input
                      type="email"
                      required
                      value={barberEmail}
                      onChange={(e) => setBarberEmail(e.target.value)}
                      placeholder="barbeiro@estudioclip.com"
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">WhatsApp / Telefone *</span>
                    <input
                      type="tel"
                      required
                      value={barberPhone}
                      onChange={(e) => setBarberPhone(e.target.value)}
                      placeholder="11999999999"
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>
                </div>

                {barberMode === 'create' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="font-medium text-on-surface-variant">
                        Senha de acesso do barbeiro *
                      </span>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={barberPassword}
                        onChange={(e) => setBarberPassword(e.target.value)}
                        placeholder="Mín. 6 caracteres"
                        className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="font-medium text-on-surface-variant">
                        NIF / Documento (9 dígitos)
                      </span>
                      <input
                        type="text"
                        maxLength={9}
                        value={barberNif}
                        onChange={(e) => setBarberNif(e.target.value)}
                        placeholder="123456789"
                        className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                      />
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="sm:col-span-2 flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">
                      Especialidades (separadas por vírgula)
                    </span>
                    <input
                      type="text"
                      value={barberSpecialties}
                      onChange={(e) => setBarberSpecialties(e.target.value)}
                      placeholder="Fade, Tesoura, Barboterapia"
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">Comissão (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={barberCommission}
                      onChange={(e) => setBarberCommission(e.target.value)}
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>
                </div>

                {barberModalError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-medium">
                    {barberModalError}
                  </div>
                )}

                {barberInviteToken && (
                  <div className="p-3.5 rounded-xl bg-live/10 border border-live/30 space-y-1">
                    <span className="font-semibold text-live block">
                      Convite criado! Envie este token ao barbeiro:
                    </span>
                    <code className="font-mono text-primary block break-all">
                      {barberInviteToken}
                    </code>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddBarberModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-outline bg-surface-paper hover:bg-surface-container-low text-on-surface font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingBarber}
                    className="px-5 py-2.5 rounded-xl bg-accent hover:opacity-90 disabled:opacity-60 text-white font-medium cursor-pointer transition-opacity"
                  >
                    {isSavingBarber
                      ? 'Salvando...'
                      : barberMode === 'create'
                        ? 'Cadastrar barbeiro'
                        : 'Gerar convite'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: ADICIONAR SERVIÇO */}
      <AnimatePresence>
        {showAddServiceModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setShowAddServiceModal(false)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-surface-paper border border-outline rounded-2xl shadow-xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                    Catálogo da unidade
                  </span>
                  <h2 className="font-headline font-semibold text-xl text-primary">
                    Novo serviço
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddServiceModal(false)}
                  className="p-1.5 rounded-lg hover:bg-surface-container-low cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={(e) => void handleSaveService(e)} className="space-y-4 text-xs">
                <label className="flex flex-col gap-1">
                  <span className="font-medium text-on-surface-variant">Nome do serviço *</span>
                  <input
                    type="text"
                    required
                    value={srvName}
                    onChange={(e) => setSrvName(e.target.value)}
                    placeholder="Ex: Corte Clássico / Fade de Precisão"
                    className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-medium text-on-surface-variant">Descrição *</span>
                  <textarea
                    rows={2}
                    required
                    value={srvDescription}
                    onChange={(e) => setSrvDescription(e.target.value)}
                    placeholder="Descreva os detalhes do procedimento..."
                    className="border border-outline rounded-xl p-3 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary resize-none"
                  />
                </label>

                <div className="grid grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">Duração (min) *</span>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      required
                      value={srvDuration}
                      onChange={(e) => setSrvDuration(e.target.value)}
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">Intervalo (min)</span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={srvBuffer}
                      onChange={(e) => setSrvBuffer(e.target.value)}
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-medium text-on-surface-variant">Preço (R$) *</span>
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      required
                      value={srvPrice}
                      onChange={(e) => setSrvPrice(e.target.value)}
                      className="border border-outline rounded-xl px-3 py-2.5 bg-surface-container-low/60 text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>
                </div>

                {srvModalError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-medium">
                    {srvModalError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddServiceModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-outline bg-surface-paper hover:bg-surface-container-low text-on-surface font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingService}
                    className="px-5 py-2.5 rounded-xl bg-accent hover:opacity-90 disabled:opacity-60 text-white font-medium cursor-pointer transition-opacity"
                  >
                    {isSavingService ? 'Salvando...' : 'Adicionar serviço'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
