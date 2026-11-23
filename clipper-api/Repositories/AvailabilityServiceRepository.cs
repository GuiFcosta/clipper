using Clipper.Api.Data;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Clipper.Api.Repositories;

public class AvailabilityServiceRepository(ApplicationDbContext context) : IAvailabilityServiceRepository
{
    public async Task<BarberSchedule?> GetBarberScheduleAsync(int barberId, DayOfWeek dayOfWeek)
    {
        return await context.BarberSchedules
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(bs => bs.BarberId == barberId && bs.DayOfWeek == dayOfWeek);
    }

    public async Task<IEnumerable<Appointment>> GetBarberAppointmentsAsync(int barberId, DateOnly date)
    {
        var startOfDayUtc = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var endOfDayUtc = date.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        return await context.Appointments
            .IgnoreQueryFilters()
            .Include(a => a.Service)
            .Include(a => a.AppointmentServices)
                .ThenInclude(asi => asi.Service)
            .Where(a => a.BarberId == barberId
                        && a.Status != AppointmentStatus.Cancelled
                        && a.StartTime >= startOfDayUtc
                        && a.StartTime < endOfDayUtc)
            .ToListAsync();
    }

    public async Task<IEnumerable<TimeBlock>> GetBarberTimeBlocksAsync(int barberId, DateOnly date)
    {
        var startOfDayUtc = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var endOfDayUtc = date.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        var barberShopId = await context.Barbers
            .IgnoreQueryFilters()
            .Where(b => b.Id == barberId)
            .Select(b => b.BarberShopId)
            .FirstOrDefaultAsync();

        var candidateBlocks = await context.TimeBlocks
            .IgnoreQueryFilters()
            .Where(tb => tb.BarberId == barberId ||
                         (tb.BarberId == null && barberShopId.HasValue && tb.BarberShopId == barberShopId.Value))
            .ToListAsync();

        return candidateBlocks.Where(tb =>
        {
            if (tb.StartDateTime < endOfDayUtc && tb.EndDateTime > startOfDayUtc)
                return true;

            if (tb.IsRecurring)
            {
                if (tb.RecurringDays == null || tb.RecurringDays.Count == 0 || tb.RecurringDays.Contains(date.DayOfWeek))
                    return true;
            }

            return false;
        }).ToList();
    }

    public async Task<IEnumerable<SlotHold>> GetActiveSlotHoldsAsync(int barberId, DateOnly date, DateTime nowUtc)
    {
        return await context.SlotHolds
            .Where(sh => sh.BarberId == barberId && sh.Date == date && sh.ExpiresAtUtc > nowUtc)
            .ToListAsync();
    }

    public async Task<SlotHold?> GetSlotHoldByTokenAsync(string holdToken)
    {
        return await context.SlotHolds
            .FirstOrDefaultAsync(sh => sh.HoldToken == holdToken);
    }

    public async Task<SlotHold> CreateSlotHoldAsync(SlotHold hold)
    {
        context.SlotHolds.Add(hold);
        await context.SaveChangesAsync();
        return hold;
    }

    public async Task DeleteSlotHoldAsync(SlotHold hold)
    {
        context.SlotHolds.Remove(hold);
        await context.SaveChangesAsync();
    }
}
