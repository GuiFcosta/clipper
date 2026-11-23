using Clipper.Api.Common;
using Clipper.Api.Data;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.BarberShopDto;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Clipper.Api.Repositories;

public class BarberShopRepository(ApplicationDbContext context) : IBarberShopRepository
{
    public async Task<PagedResult<BarberShop>> GetPagedBarberShops(int page, int pageSize, string? search = null)
    {
        var query = context.BarberShops
            .Include(bs => bs.Barbers)
            .Include(bs => bs.Reviews)
            .Include(bs => bs.Services)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(bs =>
                bs.Name.ToLower().Contains(term) ||
                bs.Address.ToLower().Contains(term) ||
                bs.Neighborhood.ToLower().Contains(term) ||
                bs.City.ToLower().Contains(term));
        }

        var totalCount = await query.CountAsync();
        var items = await query
            .OrderBy(bs => bs.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return PagedResult<BarberShop>.Create(items, page, pageSize, totalCount);
    }

    public async Task<IEnumerable<BarberShop>> GetAllBarberShops()
    {
        return await context.BarberShops
            .Include(bs => bs.Barbers)
            .Include(bs => bs.Reviews)
            .ToListAsync();
    }

    public async Task<IEnumerable<BarberShop>> GetAllBarberShopsWithDetailsAsync()
    {
        return await context.BarberShops
            .IgnoreQueryFilters()
            .Include(bs => bs.Barbers)
            .Include(bs => bs.Services)
            .Include(bs => bs.Reviews)
            .ToListAsync();
    }

    public async Task<BarberShop?> GetBarberShopById(int id)
    {
        return await context.BarberShops
            .Include(bs => bs.Barbers)
            .Include(bs => bs.Reviews)
            .Include(bs => bs.Services)
            .FirstOrDefaultAsync(bs => bs.Id == id);
    }

    public async Task<bool> ExistsAsync(int id)
    {
        return await context.BarberShops.AnyAsync(bs => bs.Id == id);
    }

    public async Task<BarberShopDashboardDto> GetDashboardMetricsAsync(int barberShopId, DateOnly? fromDate = null, DateOnly? toDate = null)
    {
        var appointmentsQuery = context.Appointments
            .IgnoreQueryFilters()
            .Include(a => a.Service)
            .Include(a => a.AppointmentServices)
                .ThenInclude(asi => asi.Service)
            .Include(a => a.Barber)
            .Include(a => a.Customer)
            .Where(a => a.BarberShopId == barberShopId);

        if (fromDate.HasValue)
        {
            var fromUtc = fromDate.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            appointmentsQuery = appointmentsQuery.Where(a => a.StartTime >= fromUtc);
        }

        if (toDate.HasValue)
        {
            var toExclusiveUtc = toDate.Value.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            appointmentsQuery = appointmentsQuery.Where(a => a.StartTime < toExclusiveUtc);
        }

        var appointments = await appointmentsQuery.ToListAsync();
        var reviews = await context.Reviews
            .IgnoreQueryFilters()
            .Where(r => r.BarberShopId == barberShopId)
            .ToListAsync();

        var barbers = await context.Barbers
            .IgnoreQueryFilters()
            .Include(b => b.BarberSchedule)
            .Where(b => b.BarberShopId == barberShopId)
            .ToListAsync();

        var total = appointments.Count;
        var completed = appointments.Count(a => a.Status == AppointmentStatus.Completed);
        var confirmed = appointments.Count(a => a.Status == AppointmentStatus.Confirmed);
        var inChair = appointments.Count(a => a.Status == AppointmentStatus.InChair);
        var pending = appointments.Count(a => a.Status == AppointmentStatus.Pending);
        var cancelled = appointments.Count(a => a.Status == AppointmentStatus.Cancelled);

        var cancellationRate = total > 0 ? Math.Round(cancelled * 100.0 / total, 2) : 0;

        static decimal ResolveAppointmentRevenue(Appointment a) =>
            a.FinalPrice > 0
                ? a.FinalPrice
                : (a.AppointmentServices is { Count: > 0 }
                    ? a.AppointmentServices.Sum(x => x.Price > 0 ? x.Price : (x.Service?.Price ?? 0m))
                    : (a.Service?.Price ?? 0m));

        var totalRevenue = appointments
            .Where(a => a.Status == AppointmentStatus.Completed)
            .Sum(ResolveAppointmentRevenue);

        var estimatedRevenue = appointments
            .Where(a => a.Status is AppointmentStatus.Completed or AppointmentStatus.Confirmed or AppointmentStatus.InChair)
            .Sum(ResolveAppointmentRevenue);

        var avgRating = reviews.Count > 0 ? Math.Round(reviews.Average(r => (double)r.Rating), 2) : 0;

        // Real-time operational KPIs for today
        var nowUtc = DateTime.UtcNow;
        var todayDate = DateOnly.FromDateTime(nowUtc);
        var todayStartUtc = todayDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var todayEndUtc = todayDate.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        var todayAppointments = await context.Appointments
            .IgnoreQueryFilters()
            .Include(a => a.Customer)
            .Include(a => a.Barber)
            .Include(a => a.Service)
            .Where(a => a.BarberShopId == barberShopId && a.StartTime >= todayStartUtc && a.StartTime < todayEndUtc)
            .OrderBy(a => a.StartTime)
            .ToListAsync();

        var inChairNowCount = todayAppointments.Count(a => a.Status == AppointmentStatus.InChair);

        var nextConfirmed = todayAppointments
            .FirstOrDefault(a => a.Status == AppointmentStatus.Confirmed && a.StartTime >= nowUtc.AddMinutes(-15));

        NextCheckInDto? nextCheckIn = nextConfirmed != null
            ? new NextCheckInDto
            {
                AppointmentId = nextConfirmed.Id,
                BookingCode = !string.IsNullOrWhiteSpace(nextConfirmed.BookingCode)
                    ? nextConfirmed.BookingCode
                    : $"#CLP-{1000 + nextConfirmed.Id}",
                CustomerName = nextConfirmed.Customer?.Name ?? string.Empty,
                BarberName = nextConfirmed.Barber?.Name ?? string.Empty,
                ServiceName = nextConfirmed.Service?.Name ?? string.Empty,
                StartTime = nextConfirmed.StartTime.ToString("yyyy-MM-dd HH:mm")
            }
            : null;

        // Occupancy Today (%): total booked non-cancelled minutes today / total working schedule capacity minutes today
        var bookedMinutesToday = todayAppointments
            .Where(a => a.Status != AppointmentStatus.Cancelled)
            .Sum(a => a.TotalDurationMinutes > 0 ? a.TotalDurationMinutes : (a.Service?.Duration ?? 30));

        var totalCapacityMinutesToday = 0.0;
        foreach (var b in barbers)
        {
            var sched = b.BarberSchedule?.FirstOrDefault(s => s.DayOfWeek == todayDate.DayOfWeek);
            if (sched != null && sched.EndTime > sched.StartTime)
            {
                var workSpan = (sched.EndTime - sched.StartTime).TotalMinutes;
                var lunchSpan = sched.LunchBreakEndTime > sched.LunchBreakStartTime
                    ? (sched.LunchBreakEndTime - sched.LunchBreakStartTime).TotalMinutes
                    : 0;
                totalCapacityMinutesToday += Math.Max(0, workSpan - lunchSpan);
            }
            else
            {
                totalCapacityMinutesToday += 480; // Default 8h capacity when schedule not explicitly set
            }
        }

        var occupancyTodayPct = totalCapacityMinutesToday > 0
            ? Math.Min(100.0, Math.Round(bookedMinutesToday * 100.0 / totalCapacityMinutesToday, 1))
            : 0;

        var barberPerformance = barbers.Select(b =>
        {
            var barberCompleted = appointments
                .Where(a => a.BarberId == b.Id && a.Status == AppointmentStatus.Completed)
                .ToList();
            var barberReviews = reviews.Where(r => r.BarberId == b.Id).ToList();
            var rev = barberCompleted.Sum(ResolveAppointmentRevenue);
            var commissionRate = b.CommissionPercentage > 0 ? b.CommissionPercentage : 50m;

            return new BarberPerformanceDto
            {
                BarberId = b.Id,
                BarberName = b.Name,
                Bench = b.Bench,
                IsOnline = b.IsOnline,
                CompletedAppointments = barberCompleted.Count,
                Revenue = rev,
                CommissionEarned = Math.Round(rev * (commissionRate / 100m), 2),
                AverageRating = barberReviews.Count > 0 ? Math.Round(barberReviews.Average(r => (double)r.Rating), 2) : 0
            };
        })
        .OrderByDescending(bp => bp.Revenue)
        .ToList();

        var topServices = appointments
            .Where(a => a.Status != AppointmentStatus.Cancelled && a.Service != null)
            .GroupBy(a => new { a.ServiceId, a.Service.Name })
            .Select(g => new TopServiceDto
            {
                ServiceId = g.Key.ServiceId,
                ServiceName = g.Key.Name,
                BookingsCount = g.Count(),
                Revenue = g.Where(a => a.Status == AppointmentStatus.Completed).Sum(ResolveAppointmentRevenue)
            })
            .OrderByDescending(ts => ts.BookingsCount)
            .ToList();

        return new BarberShopDashboardDto
        {
            BarberShopId = barberShopId,
            FromDate = fromDate,
            ToDate = toDate,
            TotalAppointments = total,
            CompletedAppointments = completed,
            ConfirmedAppointments = confirmed,
            InChairAppointments = inChair,
            PendingAppointments = pending,
            CancelledAppointments = cancelled,
            CancellationRatePercentage = cancellationRate,
            OccupancyTodayPercentage = occupancyTodayPct,
            InChairNowCount = inChairNowCount,
            NextCheckIn = nextCheckIn,
            TotalRevenue = totalRevenue,
            EstimatedRevenue = estimatedRevenue,
            AverageRating = avgRating,
            TotalReviews = reviews.Count,
            BarberPerformance = barberPerformance,
            TopServices = topServices
        };
    }

    public Task CreateBarberShop(BarberShop barberShop)
    {
        context.BarberShops.Add(barberShop);
        return context.SaveChangesAsync();
    }

    public async Task UpdateBarberShop(BarberShop barberShop)
    {
        context.BarberShops.Update(barberShop);
        await context.SaveChangesAsync();
    }

    public async Task DeleteBarberShop(int id)
    {
        var barberShop = await context.BarberShops.FindAsync(id);
        if (barberShop == null)
            return;

        context.BarberShops.Remove(barberShop);
        await context.SaveChangesAsync();
    }
}
