namespace Clipper.Api.Models.Dto.Appointment;

public static class AppointmentMappingExtensions
{
    public static AppointmentDto ToDto(
        this Entities.Appointment appointment,
        bool hasReview = false,
        int customerVisitsCount = 0)
    {
        if (appointment == null)
            throw new ArgumentNullException(nameof(appointment));

        var serviceItems = appointment.AppointmentServices is { Count: > 0 }
            ? appointment.AppointmentServices.Select(x => new AppointmentServiceItemDto
            {
                ServiceId = x.ServiceId,
                ServiceName = x.Service?.Name ?? appointment.Service?.Name ?? string.Empty,
                DurationMinutes = x.DurationMinutes > 0 ? x.DurationMinutes : (x.Service?.Duration ?? 0),
                Price = x.Price > 0 ? x.Price : (x.Service?.Price ?? 0m)
            }).ToList()
            : (appointment.Service != null
                ? [
                    new AppointmentServiceItemDto
                    {
                        ServiceId = appointment.ServiceId,
                        ServiceName = appointment.Service.Name,
                        DurationMinutes = appointment.Service.Duration,
                        Price = appointment.Service.Price
                    }
                ]
                : []);

        var serviceIds = serviceItems.Count > 0
            ? serviceItems.Select(x => x.ServiceId).ToList()
            : [appointment.ServiceId];

        var totalDuration = appointment.TotalDurationMinutes > 0
            ? appointment.TotalDurationMinutes
            : (serviceItems.Count > 0 ? serviceItems.Sum(x => x.DurationMinutes) : (appointment.Service?.Duration ?? 0));

        var basePrice = appointment.OriginalPrice > 0
            ? appointment.OriginalPrice
            : (serviceItems.Count > 0 ? serviceItems.Sum(x => x.Price) : (appointment.Service?.Price ?? 0m));

        var finalPrice = appointment.FinalPrice > 0
            ? appointment.FinalPrice
            : Math.Max(0, basePrice - appointment.DiscountAmount);

        var combinedServiceName = serviceItems.Count > 1
            ? string.Join(" + ", serviceItems.Select(x => x.ServiceName).Where(n => !string.IsNullOrWhiteSpace(n)))
            : (appointment.Service?.Name ?? serviceItems.FirstOrDefault()?.ServiceName);

        return new AppointmentDto
        {
            Id = appointment.Id,
            StartTime = appointment.StartTime.ToString("yyyy-MM-dd HH:mm"),
            EndTime = appointment.EndTime,
            Status = appointment.Status,
            Notes = appointment.Notes,
            BookingCode = !string.IsNullOrWhiteSpace(appointment.BookingCode)
                ? appointment.BookingCode
                : $"#CLP-{1000 + appointment.Id}",
            PaymentMethod = appointment.PaymentMethod.ToString().ToLowerInvariant(),
            PaymentStatus = appointment.PaymentStatus.ToString(),
            OriginalPrice = basePrice,
            DiscountAmount = appointment.DiscountAmount,
            FinalPrice = finalPrice,
            PixQrCodePayload = appointment.PixQrCodePayload,
            CheckedInAtUtc = appointment.CheckedInAtUtc,
            HasReview = hasReview,

            // Customer info
            CustomerId = appointment.CustomerId,
            CustomerName = appointment.Customer?.Name,
            CustomerEmail = appointment.Customer?.Email,
            CustomerPhone = appointment.Customer?.PhoneNumber,
            CustomerVisitsCount = customerVisitsCount > 0
                ? customerVisitsCount
                : (appointment.Customer?.Appointments?.Count(a => a.Status == Enums.AppointmentStatus.Completed) ?? 0),

            // Barber info
            BarberId = appointment.BarberId,
            BarberName = appointment.Barber?.Name,
            BarberBench = appointment.Barber?.Bench,

            // BarberShop info
            BarberShopId = appointment.BarberShopId,
            BarberShopName = appointment.BarberShop?.Name,

            // Service info
            ServiceId = appointment.ServiceId,
            ServiceName = combinedServiceName,
            ServiceDuration = totalDuration,
            ServicePrice = finalPrice,
            ServiceIds = serviceIds,
            Services = serviceItems
        };
    }

    public static IEnumerable<AppointmentDto> ToDtos(this IEnumerable<Entities.Appointment> appointments)
    {
        return appointments.Select(a => a.ToDto());
    }
}
