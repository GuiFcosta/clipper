using Clipper.Api.Models.Enums;

namespace Clipper.Api.Models.Dto.Appointment;

/// <summary>
/// DTO para leitura de appointments. Evita ciclos circulares na serialização JSON.
/// </summary>
public class AppointmentDto
{
    public int Id { get; set; }

    public string StartTime { get; set; } = string.Empty;

    public DateTime EndTime { get; set; }

    public AppointmentStatus Status { get; set; }

    public string? Notes { get; set; }

    public string BookingCode { get; set; } = string.Empty;

    public string PaymentMethod { get; set; } = "bench";

    public string PaymentStatus { get; set; } = "PayAtVenue";

    public decimal OriginalPrice { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal FinalPrice { get; set; }

    public string? PixQrCodePayload { get; set; }

    public DateTime? CheckedInAtUtc { get; set; }

    public bool HasReview { get; set; }

    #region Foreign Keys & Basic Info

    public int CustomerId { get; set; }

    public string? CustomerName { get; set; }

    public string? CustomerEmail { get; set; }

    public string? CustomerPhone { get; set; }

    public int CustomerVisitsCount { get; set; }

    public int BarberId { get; set; }

    public string? BarberName { get; set; }

    public string? BarberBench { get; set; }

    public int BarberShopId { get; set; }

    public string? BarberShopName { get; set; }

    public int ServiceId { get; set; }

    public string? ServiceName { get; set; }

    public int ServiceDuration { get; set; }

    public decimal? ServicePrice { get; set; }

    public IReadOnlyList<int> ServiceIds { get; set; } = [];

    public IReadOnlyList<AppointmentServiceItemDto> Services { get; set; } = [];

    #endregion
}

public class AppointmentServiceItemDto
{
    public int ServiceId { get; set; }
    public string ServiceName { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public decimal Price { get; set; }
}
