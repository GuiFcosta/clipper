using Clipper.Api.Data;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.Barber;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Clipper.Api.Repositories;

public class BarberRepository(ApplicationDbContext context) : IBarberRepository
{
    public async Task<IEnumerable<Barber>> GetAllBarbers()
    {
        return await context.Barbers
            .Include(b => b.BarberShop)
            .Include(b => b.Reviews)
            .Include(b => b.Appointments)
            .ToListAsync();
    }

    public async Task<IEnumerable<Barber>> GetAllBarbersFromBarberShop(int barberShopId)
    {
        return await context.Barbers
            .IgnoreQueryFilters()
            .Where(b => b.BarberShopId == barberShopId)
            .Include(b => b.BarberShop)
            .Include(b => b.Reviews)
            .Include(b => b.Appointments)
            .ToListAsync();
    }

    public async Task<Barber?> GetBarberById(int id)
    {
        return await context.Barbers
            .IgnoreQueryFilters()
            .Include(b => b.BarberShop)
            .Include(b => b.Reviews)
            .Include(b => b.Appointments)
            .FirstOrDefaultAsync(b => b.Id == id);
    }

    public async Task<Barber?> GetBarberByUserId(string applicationUserId)
    {
        return await context.Barbers
            .IgnoreQueryFilters()
            .Include(b => b.BarberShop)
            .Include(b => b.Reviews)
            .Include(b => b.Appointments)
            .FirstOrDefaultAsync(b => b.ApplicationUserId == applicationUserId);
    }

    public async Task<Barber?> GetBarberByInviteToken(string inviteToken)
    {
        return await context.Barbers
            .IgnoreQueryFilters()
            .Include(b => b.BarberShop)
            .FirstOrDefaultAsync(b => b.InviteToken == inviteToken);
    }

    public async Task<BarberDashboardDto> GetBarberDashboardMetricsAsync(int barberId, DateOnly? fromDate = null, DateOnly? toDate = null)
    {
        var barber = await GetBarberById(barberId);
        if (barber == null)
            return new BarberDashboardDto { BarberId = barberId };

        var query = context.Appointments
            .IgnoreQueryFilters()
            .Include(a => a.Service)
            .Include(a => a.AppointmentServices)
                .ThenInclude(asi => asi.Service)
            .Where(a => a.BarberId == barberId);

        if (fromDate.HasValue)
        {
            var fromUtc = fromDate.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(a => a.StartTime >= fromUtc);
        }

        if (toDate.HasValue)
        {
            var toExclusiveUtc = toDate.Value.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(a => a.StartTime < toExclusiveUtc);
        }

        var appointments = await query.ToListAsync();
        var reviews = await context.Reviews
            .IgnoreQueryFilters()
            .Where(r => r.BarberId == barberId)
            .ToListAsync();

        static decimal ResolvePrice(Appointment a) =>
            a.FinalPrice > 0
                ? a.FinalPrice
                : (a.AppointmentServices is { Count: > 0 }
                    ? a.AppointmentServices.Sum(x => x.Price > 0 ? x.Price : (x.Service?.Price ?? 0m))
                    : (a.Service?.Price ?? 0m));

        var completed = appointments.Where(a => a.Status == AppointmentStatus.Completed).ToList();
        var confirmedCount = appointments.Count(a => a.Status == AppointmentStatus.Confirmed);
        var inChairCount = appointments.Count(a => a.Status == AppointmentStatus.InChair);

        var revenue = completed.Sum(ResolvePrice);
        var commPct = barber.CommissionPercentage > 0 ? barber.CommissionPercentage : 50m;
        var commission = Math.Round(revenue * (commPct / 100m), 2);
        var avgRating = reviews.Count > 0 ? Math.Round(reviews.Average(r => (double)r.Rating), 2) : 0;

        return new BarberDashboardDto
        {
            BarberId = barber.Id,
            BarberName = barber.Name,
            Bench = barber.Bench,
            IsOnline = barber.IsOnline,
            FromDate = fromDate,
            ToDate = toDate,
            CompletedAppointmentsCount = completed.Count,
            ConfirmedAppointmentsCount = confirmedCount,
            InChairAppointmentsCount = inChairCount,
            RevenueGenerated = revenue,
            CommissionPercentage = commPct,
            AccumulatedCommission = commission,
            AverageRating = avgRating,
            TotalReviews = reviews.Count
        };
    }

    public Task CreateBarber(Barber barber)
    {
        context.Barbers.Add(barber);
        return context.SaveChangesAsync();
    }

    public async Task UpdateBarber(Barber barber)
    {
        context.Barbers.Update(barber);
        await context.SaveChangesAsync();
    }

    public async Task DeleteBarber(int id)
    {
        var barber = await context.Barbers.FindAsync(id);
        if (barber == null)
            return;

        context.Barbers.Remove(barber);
        await context.SaveChangesAsync();
    }
}
