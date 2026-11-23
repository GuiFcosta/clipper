using System.Security.Cryptography;
using Clipper.Api.Common;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.Availability;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;

namespace Clipper.Api.Services;

public interface IAvailabilityService
{
    Task<IEnumerable<TimeSpan>> GetAvailableTimeSlots(int barberId, DateOnly date, TimeSpan appointmentDuration);
    Task<Result<IEnumerable<TimeSpan>>> GetAvailableSlotsByServiceAsync(int barberId, DateOnly date, int serviceId);
    Task<Result<IEnumerable<TimeSpan>>> GetAvailableSlotsAsync(
        int barberId,
        DateOnly date,
        int? serviceId = null,
        IReadOnlyList<int>? serviceIds = null,
        int? durationMinutes = null);
    Task<Result<SlotHoldResponseDto>> HoldSlotAsync(SlotHoldRequestDto dto);
    Task<Result> ReleaseSlotHoldAsync(string holdToken);
}

public class AvailabilityService(
    IAvailabilityServiceRepository serviceRepository,
    IServiceRepository? catalogRepository = null,
    IBarberRepository? barberRepository = null) : IAvailabilityService
{
    private const int SlotIntervalMinutes = 15;

    public Task<Result<IEnumerable<TimeSpan>>> GetAvailableSlotsByServiceAsync(int barberId, DateOnly date, int serviceId) =>
        GetAvailableSlotsAsync(barberId, date, serviceId, null, null);

    public async Task<Result<IEnumerable<TimeSpan>>> GetAvailableSlotsAsync(
        int barberId,
        DateOnly date,
        int? serviceId = null,
        IReadOnlyList<int>? serviceIds = null,
        int? durationMinutes = null)
    {
        if (barberId <= 0)
            return Result.Failure<IEnumerable<TimeSpan>>(Error.Validation("Availability.InvalidBarberId", "BarberId should be positive."));

        Barber? barber = null;
        if (barberRepository != null)
        {
            barber = await barberRepository.GetBarberById(barberId);
            if (barber == null)
                return Result.Failure<IEnumerable<TimeSpan>>(Error.NotFound("Barber.NotFound", $"Barber with ID {barberId} was not found."));
        }

        // Direct duration override
        if (durationMinutes.HasValue && durationMinutes.Value > 0 &&
            (!serviceId.HasValue || serviceId.Value <= 0) &&
            (serviceIds == null || serviceIds.Count == 0))
        {
            var slots = await GetAvailableTimeSlots(barberId, date, TimeSpan.FromMinutes(durationMinutes.Value));
            return Result.Success(slots);
        }

        var combinedIds = new List<int>();
        if (serviceIds is { Count: > 0 })
            combinedIds.AddRange(serviceIds.Where(id => id > 0));
        if (serviceId.HasValue && serviceId.Value > 0 && !combinedIds.Contains(serviceId.Value))
            combinedIds.Add(serviceId.Value);

        if (combinedIds.Count == 0)
        {
            if (durationMinutes.HasValue && durationMinutes.Value > 0)
            {
                var slots = await GetAvailableTimeSlots(barberId, date, TimeSpan.FromMinutes(durationMinutes.Value));
                return Result.Success(slots);
            }

            return Result.Failure<IEnumerable<TimeSpan>>(Error.Validation("Availability.InvalidServiceId", "At least one positive serviceId or durationMinutes must be provided."));
        }

        if (catalogRepository == null)
            return Result.Failure<IEnumerable<TimeSpan>>(Error.Failure("Availability.NotConfigured", "Service catalog repository is not configured."));

        var totalMinutes = 0;
        foreach (var id in combinedIds.Distinct())
        {
            var service = await catalogRepository.GetServiceById(id);
            if (service == null || !service.IsActive)
                return Result.Failure<IEnumerable<TimeSpan>>(Error.NotFound("Service.NotFound", $"Active service with ID {id} was not found."));

            if (barber != null && barber.BarberShopId != service.BarberShopId)
                return Result.Failure<IEnumerable<TimeSpan>>(Error.Validation("Availability.ShopMismatch", "The selected service does not belong to this barber's shop."));

            totalMinutes += service.Duration + service.BufferMinutes;
        }

        if (durationMinutes.HasValue && durationMinutes.Value > totalMinutes)
            totalMinutes = durationMinutes.Value;

        var availableSlots = await GetAvailableTimeSlots(barberId, date, TimeSpan.FromMinutes(totalMinutes));
        return Result.Success(availableSlots);
    }

    public async Task<Result<SlotHoldResponseDto>> HoldSlotAsync(SlotHoldRequestDto dto)
    {
        if (dto.BarberId <= 0)
            return Result.Failure<SlotHoldResponseDto>(Error.Validation("Availability.InvalidBarberId", "BarberId should be positive."));

        if (!TimeSpan.TryParse(dto.StartTime, out var startTime))
            return Result.Failure<SlotHoldResponseDto>(Error.Validation("Availability.InvalidStartTime", "Invalid StartTime format. Expected 'HH:mm'."));

        Barber? barber = null;
        if (barberRepository != null)
        {
            barber = await barberRepository.GetBarberById(dto.BarberId);
            if (barber == null)
                return Result.Failure<SlotHoldResponseDto>(Error.NotFound("Barber.NotFound", $"Barber with ID {dto.BarberId} was not found."));
        }

        var totalDurationMinutes = dto.DurationMinutes ?? 0;
        var ids = new List<int>();
        if (dto.ServiceIds is { Count: > 0 })
            ids.AddRange(dto.ServiceIds.Where(x => x > 0));
        if (dto.ServiceId.HasValue && dto.ServiceId.Value > 0 && !ids.Contains(dto.ServiceId.Value))
            ids.Add(dto.ServiceId.Value);

        if (ids.Count > 0 && catalogRepository != null)
        {
            var calcMinutes = 0;
            foreach (var id in ids.Distinct())
            {
                var svc = await catalogRepository.GetServiceById(id);
                if (svc == null || !svc.IsActive)
                    return Result.Failure<SlotHoldResponseDto>(Error.NotFound("Service.NotFound", $"Active service with ID {id} was not found."));

                if (barber != null && barber.BarberShopId != svc.BarberShopId)
                    return Result.Failure<SlotHoldResponseDto>(Error.Validation("Availability.ShopMismatch", "Service does not belong to this barber's shop."));

                calcMinutes += svc.Duration + svc.BufferMinutes;
            }
            if (calcMinutes > 0)
                totalDurationMinutes = calcMinutes;
        }

        if (totalDurationMinutes <= 0)
            totalDurationMinutes = 30;

        var duration = TimeSpan.FromMinutes(totalDurationMinutes);
        var availableSlots = (await GetAvailableTimeSlots(dto.BarberId, dto.Date, duration)).ToList();

        if (!availableSlots.Contains(startTime))
        {
            return Result.Failure<SlotHoldResponseDto>(Error.Conflict(
                "Availability.SlotUnavailable",
                "The requested slot is currently unavailable or already held by another customer."));
        }

        var holdSeconds = dto.HoldDurationSeconds is > 0 and <= 900 ? dto.HoldDurationSeconds : 300;
        var nowUtc = DateTime.UtcNow;
        var expiresAtUtc = nowUtc.AddSeconds(holdSeconds);
        var holdToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
        var endTime = startTime.Add(duration);
        var shopId = dto.BarberShopId ?? barber?.BarberShopId ?? 0;

        var hold = new SlotHold
        {
            HoldToken = holdToken,
            BarberId = dto.BarberId,
            BarberShopId = shopId,
            Date = dto.Date,
            StartTime = startTime,
            EndTime = endTime,
            CreatedAtUtc = nowUtc,
            ExpiresAtUtc = expiresAtUtc,
            CustomerSessionId = dto.CustomerSessionId
        };

        await serviceRepository.CreateSlotHoldAsync(hold);

        return Result.Success(new SlotHoldResponseDto
        {
            HoldToken = holdToken,
            BarberId = dto.BarberId,
            BarberShopId = shopId,
            Date = dto.Date,
            StartTime = startTime.ToString(@"hh\:mm"),
            EndTime = endTime.ToString(@"hh\:mm"),
            DurationMinutes = totalDurationMinutes,
            ExpiresAtUtc = expiresAtUtc,
            RemainingSeconds = holdSeconds
        });
    }

    public async Task<Result> ReleaseSlotHoldAsync(string holdToken)
    {
        if (string.IsNullOrWhiteSpace(holdToken))
            return Result.Failure(Error.Validation("Availability.InvalidHoldToken", "HoldToken is required."));

        var hold = await serviceRepository.GetSlotHoldByTokenAsync(holdToken);
        if (hold == null)
            return Result.Success();

        await serviceRepository.DeleteSlotHoldAsync(hold);
        return Result.Success();
    }

    public async Task<IEnumerable<TimeSpan>> GetAvailableTimeSlots(int barberId, DateOnly date, TimeSpan appointmentDuration)
    {
        // Validações
        if (barberId <= 0)
            throw new ArgumentException("BarberId should be positive.", nameof(barberId));

        if (appointmentDuration <= TimeSpan.Zero)
            throw new ArgumentException("The appointment duration should be greater than zero.", nameof(appointmentDuration));

        if (date < DateOnly.FromDateTime(DateTime.UtcNow))
            return Enumerable.Empty<TimeSpan>();

        // Obter o horário do barbeiro
        var schedule = await serviceRepository.GetBarberScheduleAsync(barberId, date.DayOfWeek);
        if (schedule == null)
            return Enumerable.Empty<TimeSpan>();

        // Obter períodos ocupados (consultas + blocos de tempo + holds temporários ativos)
        var occupiedSlots = await GetOccupiedSlotsAsync(barberId, date, schedule);

        // Gerar slots disponíveis
        var availableSlots = GenerateAvailableSlots(schedule, occupiedSlots, appointmentDuration);

        return availableSlots;
    }

    private async Task<List<(TimeSpan Start, TimeSpan End)>> GetOccupiedSlotsAsync(int barberId, DateOnly date, BarberSchedule schedule)
    {
        var occupiedSlots = new List<(TimeSpan Start, TimeSpan End)>();

        // Adicionar consultas agendadas (ignorando canceladas por segurança também no serviço)
        var appointments = await serviceRepository.GetBarberAppointmentsAsync(barberId, date);
        occupiedSlots.AddRange(appointments
            .Where(a => a.Status != AppointmentStatus.Cancelled)
            .Select(a => (a.StartTime.TimeOfDay, a.EndTime.TimeOfDay)));

        // Adicionar blocos de tempo indisponíveis (suportando blocos intradia, múltiplos dias e recorrentes)
        var timeBlocks = await serviceRepository.GetBarberTimeBlocksAsync(barberId, date);
        var dayStart = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var dayEnd = date.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        foreach (var tb in timeBlocks)
        {
            if (tb.IsRecurring && (tb.StartDateTime >= dayEnd || tb.EndDateTime <= dayStart))
            {
                var recStart = tb.StartDateTime.TimeOfDay;
                var recEnd = tb.EndDateTime.TimeOfDay;
                if (recEnd <= recStart)
                    recEnd = TimeSpan.FromHours(24);
                if (recStart < recEnd)
                    occupiedSlots.Add((recStart, recEnd));
                continue;
            }

            var startUtc = DateTime.SpecifyKind(tb.StartDateTime, DateTimeKind.Utc);
            var endUtc = DateTime.SpecifyKind(tb.EndDateTime, DateTimeKind.Utc);

            var blockStart = startUtc <= dayStart ? TimeSpan.Zero : startUtc.TimeOfDay;
            var blockEnd = endUtc >= dayEnd ? TimeSpan.FromHours(24) : endUtc.TimeOfDay;

            if (blockStart < blockEnd)
                occupiedSlots.Add((blockStart, blockEnd));
        }

        // Adicionar reservas temporárias ativas (Slot Holds)
        var activeHolds = await serviceRepository.GetActiveSlotHoldsAsync(barberId, date, DateTime.UtcNow);
        if (activeHolds != null)
        {
            foreach (var hold in activeHolds)
            {
                if (hold.StartTime < hold.EndTime)
                    occupiedSlots.Add((hold.StartTime, hold.EndTime));
            }
        }

        // Adicionar pausa de almoço (se configurada)
        if (schedule.LunchBreakStartTime < schedule.LunchBreakEndTime)
            occupiedSlots.Add((schedule.LunchBreakStartTime, schedule.LunchBreakEndTime));

        return occupiedSlots;
    }

    private List<TimeSpan> GenerateAvailableSlots(BarberSchedule schedule, List<(TimeSpan Start, TimeSpan End)> occupiedSlots, TimeSpan appointmentDuration)
    {
        var availableSlots = new List<TimeSpan>();
        var slotInterval = TimeSpan.FromMinutes(SlotIntervalMinutes);
        var currentTime = schedule.StartTime;

        while (currentTime + appointmentDuration <= schedule.EndTime)
        {
            var slotEndTime = currentTime + appointmentDuration;

            // Verificar se este slot colide com qualquer período ocupado
            if (!HasConflict(currentTime, slotEndTime, occupiedSlots))
            {
                availableSlots.Add(currentTime);
            }

            currentTime = currentTime.Add(slotInterval);
        }

        return availableSlots;
    }

    private static bool HasConflict(TimeSpan slotStart, TimeSpan slotEnd, List<(TimeSpan Start, TimeSpan End)> occupiedSlots)
    {
        return occupiedSlots.Any(occupied => slotStart < occupied.End && slotEnd > occupied.Start);
    }
}
