using Clipper.Api.Common;
using Clipper.Api.Constants;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.Customer;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;

namespace Clipper.Api.Services;

public interface ICustomerService
{
    Task<Result<PagedResult<CustomerDto>>> GetPagedAsync(int page, int pageSize, string? search = null);
    Task<Result<CustomerDto>> GetByIdAsync(int id);
    Task<Result<CustomerDto>> GetByEmailAsync(string email);
    Task<Result<CustomerDto>> GetByNameAsync(string name);
    Task<Result<CustomerStatsDto>> GetMyStatsAsync();
    Task<Result<IEnumerable<QuickRebookItemDto>>> GetMyQuickRebookAsync();
    Task<Result> UpdateAsync(int id, CustomerDto dto);
    Task<Result> DeleteAsync(int id);
}

public class CustomerService(
    ICustomerRepository repository,
    ICurrentUserService currentUserService,
    IAppointmentRepository? appointmentRepository = null,
    IAvailabilityService? availabilityService = null) : ICustomerService
{
    public async Task<Result<PagedResult<CustomerDto>>> GetPagedAsync(int page, int pageSize, string? search = null)
    {
        var paged = await repository.GetPagedCustomers(page, pageSize, search);
        var dtos = paged.Items.Select(ToDto).ToList();
        return Result.Success(PagedResult<CustomerDto>.Create(dtos, paged.Page, paged.PageSize, paged.TotalCount));
    }

    public async Task<Result<CustomerDto>> GetByIdAsync(int id)
    {
        if (currentUserService.IsInRole(UserRoles.Customer) && currentUserService.GetCustomerId() != id)
            return Result.Failure<CustomerDto>(Error.Forbidden("Customer.Forbidden", "Customers can only view their own profile."));

        var customer = await repository.GetCustomerById(id);
        if (customer == null)
            return Result.Failure<CustomerDto>(Error.NotFound("Customer.NotFound", $"Customer with ID {id} was not found."));

        return Result.Success(ToDto(customer));
    }

    public async Task<Result<CustomerDto>> GetByEmailAsync(string email)
    {
        var customer = await repository.GetCustomerByEmail(email);
        if (customer == null)
            return Result.Failure<CustomerDto>(Error.NotFound("Customer.NotFound", $"Customer with email '{email}' was not found."));

        if (currentUserService.IsInRole(UserRoles.Customer) && currentUserService.GetCustomerId() != customer.Id)
            return Result.Failure<CustomerDto>(Error.Forbidden("Customer.Forbidden", "Customers can only view their own profile."));

        return Result.Success(ToDto(customer));
    }

    public async Task<Result<CustomerDto>> GetByNameAsync(string name)
    {
        var customer = await repository.GetCustomerByName(name);
        if (customer == null)
            return Result.Failure<CustomerDto>(Error.NotFound("Customer.NotFound", $"Customer '{name}' was not found."));

        if (currentUserService.IsInRole(UserRoles.Customer) && currentUserService.GetCustomerId() != customer.Id)
            return Result.Failure<CustomerDto>(Error.Forbidden("Customer.Forbidden", "Customers can only view their own profile."));

        return Result.Success(ToDto(customer));
    }

    public async Task<Result<CustomerStatsDto>> GetMyStatsAsync()
    {
        var customerId = await ResolveCurrentCustomerIdAsync();
        if (!customerId.HasValue)
            return Result.Failure<CustomerStatsDto>(Error.Forbidden("Customer.Forbidden", "Customer profile not found for current authenticated user."));

        var appointments = appointmentRepository != null
            ? (await appointmentRepository.GetByCustomer(customerId.Value)).ToList()
            : [];

        var completed = appointments
            .Where(a => a.Status == AppointmentStatus.Completed)
            .OrderBy(a => a.StartTime)
            .ToList();

        var upcomingCount = appointments.Count(a =>
            a.Status is AppointmentStatus.Pending or AppointmentStatus.Confirmed or AppointmentStatus.InChair &&
            a.StartTime >= DateTime.UtcNow.AddHours(-2));

        var cancelledCount = appointments.Count(a => a.Status == AppointmentStatus.Cancelled);

        var avgFrequencyDays = 0;
        if (completed.Count >= 2)
        {
            var diffs = new List<double>();
            for (var i = 1; i < completed.Count; i++)
            {
                var diffDays = (completed[i].StartTime.Date - completed[i - 1].StartTime.Date).TotalDays;
                if (diffDays > 0)
                    diffs.Add(diffDays);
            }
            if (diffs.Count > 0)
                avgFrequencyDays = (int)Math.Round(diffs.Average());
        }
        else if (completed.Count == 1)
        {
            avgFrequencyDays = 21; // Default standard haircut cycle estimate for 1 visit
        }

        // Each scheduled appointment saves ~25 minutes compared to traditional walk-in waiting lines
        var estimatedTimeSavedMinutes = completed.Count * 25;
        var totalSpent = completed.Sum(a => a.FinalPrice > 0 ? a.FinalPrice : (a.Service?.Price ?? 0m));

        return Result.Success(new CustomerStatsDto
        {
            CustomerId = customerId.Value,
            CompletedAppointmentsCount = completed.Count,
            UpcomingAppointmentsCount = upcomingCount,
            CancelledAppointmentsCount = cancelledCount,
            AverageFrequencyDays = avgFrequencyDays,
            EstimatedTimeSavedMinutes = estimatedTimeSavedMinutes,
            TotalSpent = totalSpent
        });
    }

    public async Task<Result<IEnumerable<QuickRebookItemDto>>> GetMyQuickRebookAsync()
    {
        var customerId = await ResolveCurrentCustomerIdAsync();
        if (!customerId.HasValue)
            return Result.Failure<IEnumerable<QuickRebookItemDto>>(Error.Forbidden("Customer.Forbidden", "Customer profile not found for current authenticated user."));

        if (appointmentRepository == null)
            return Result.Success(Enumerable.Empty<QuickRebookItemDto>());

        var appointments = (await appointmentRepository.GetByCustomer(customerId.Value))
            .Where(a => a.Status != AppointmentStatus.Cancelled)
            .OrderByDescending(a => a.StartTime)
            .ToList();

        var latestGroups = appointments
            .GroupBy(a => new { a.BarberShopId, a.BarberId })
            .Select(g => g.First())
            .Take(3)
            .ToList();

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var nowTime = DateTime.UtcNow.TimeOfDay;
        var result = new List<QuickRebookItemDto>();

        foreach (var appt in latestGroups)
        {
            var durationMinutes = appt.TotalDurationMinutes > 0
                ? appt.TotalDurationMinutes
                : (appt.Service?.Duration ?? 30);
            var duration = TimeSpan.FromMinutes(durationMinutes);

            var nextDate = today;
            var nextSlots = new List<string>();

            if (availabilityService != null)
            {
                for (var dayOffset = 0; dayOffset < 7; dayOffset++)
                {
                    var checkDate = today.AddDays(dayOffset);
                    var rawSlots = (await availabilityService.GetAvailableTimeSlots(appt.BarberId, checkDate, duration)).ToList();
                    if (dayOffset == 0)
                        rawSlots = rawSlots.Where(s => s >= nowTime).ToList();

                    if (rawSlots.Count > 0)
                    {
                        nextDate = checkDate;
                        nextSlots = rawSlots.Take(4).Select(s => s.ToString(@"hh\:mm")).ToList();
                        break;
                    }
                }
            }

            result.Add(new QuickRebookItemDto
            {
                BarberShopId = appt.BarberShopId,
                BarberShopName = appt.BarberShop?.Name ?? string.Empty,
                BarberShopNeighborhood = appt.BarberShop?.Neighborhood ?? string.Empty,
                BarberShopImageUrl = appt.BarberShop?.ImageUrl ?? string.Empty,
                BarberId = appt.BarberId,
                BarberName = appt.Barber?.Name ?? string.Empty,
                BarberBench = appt.Barber?.Bench ?? $"Bancada #{appt.BarberId:D2}",
                ServiceId = appt.ServiceId,
                ServiceName = appt.Service?.Name ?? string.Empty,
                ServicePrice = appt.FinalPrice > 0 ? appt.FinalPrice : (appt.Service?.Price ?? 0m),
                ServiceDuration = durationMinutes,
                LastVisitedDate = appt.StartTime.ToString("yyyy-MM-dd"),
                NextAvailableDate = nextDate.ToString("yyyy-MM-dd"),
                NextAvailableSlots = nextSlots
            });
        }

        return Result.Success<IEnumerable<QuickRebookItemDto>>(result);
    }

    public async Task<Result> UpdateAsync(int id, CustomerDto dto)
    {
        if (id != dto.Id)
            return Result.Failure(Error.Validation("Customer.IdMismatch", "Route ID does not match payload ID."));

        if (!currentUserService.IsAdmin() && currentUserService.GetCustomerId() != id)
            return Result.Failure(Error.Forbidden("Customer.Forbidden", "You can only update your own customer profile."));

        var customer = await repository.GetCustomerById(id);
        if (customer == null)
            return Result.Failure(Error.NotFound("Customer.NotFound", $"Customer with ID {id} was not found."));

        customer.Name = dto.Name;
        customer.Email = dto.Email;
        customer.PhoneNumber = dto.PhoneNumber;

        await repository.UpdateCustomer(customer);
        return Result.Success();
    }

    public async Task<Result> DeleteAsync(int id)
    {
        if (!currentUserService.IsAdmin() && currentUserService.GetCustomerId() != id)
            return Result.Failure(Error.Forbidden("Customer.Forbidden", "You can only delete your own customer profile."));

        var customer = await repository.GetCustomerById(id);
        if (customer == null)
            return Result.Failure(Error.NotFound("Customer.NotFound", $"Customer with ID {id} was not found."));

        await repository.DeleteCustomer(customer);
        return Result.Success();
    }

    private async Task<int?> ResolveCurrentCustomerIdAsync()
    {
        var claimCustomerId = currentUserService.GetCustomerId();
        if (claimCustomerId.HasValue)
            return claimCustomerId.Value;

        var userId = currentUserService.GetUserId();
        if (!string.IsNullOrWhiteSpace(userId))
        {
            var customer = await repository.GetCustomerByUserId(userId);
            return customer?.Id;
        }

        return null;
    }

    private static CustomerDto ToDto(Customer customer) => new()
    {
        Id = customer.Id,
        Name = customer.Name,
        Email = customer.Email,
        PhoneNumber = customer.PhoneNumber
    };
}
