using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Dto.Appointment;

public class AppointmentCreateDto
{
    [Required]
    public string AppointmentTime { get; set; } = string.Empty;

    [Required]
    public string AppointmentDate { get; set; } = string.Empty;

    public int? CustomerId { get; set; }

    // Guest / Manual walk-in customer fields
    [StringLength(50)]
    public string? CustomerName { get; set; }

    [EmailAddress, StringLength(50)]
    public string? CustomerEmail { get; set; }

    [StringLength(15)]
    public string? CustomerPhone { get; set; }

    [Required]
    public int BarberId { get; set; }

    [Required]
    public int BarberShopId { get; set; }

    // Single service (backward compatible)
    public int ServiceId { get; set; }

    // Multi-service booking support
    public List<int>? ServiceIds { get; set; }

    [StringLength(500)]
    public string? Notes { get; set; }

    // "bench", "pix", "card", "cash", "mbway"
    public string? PaymentMethod { get; set; }

    public string? HoldToken { get; set; }
}

public class AppointmentGuestCreateDto
{
    [Required]
    public string AppointmentTime { get; set; } = string.Empty;

    [Required]
    public string AppointmentDate { get; set; } = string.Empty;

    [Required, StringLength(50, MinimumLength = 2)]
    public string CustomerName { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(50)]
    public string CustomerEmail { get; set; } = string.Empty;

    [Required, StringLength(15, MinimumLength = 8)]
    public string CustomerPhone { get; set; } = string.Empty;

    [Required]
    public int BarberId { get; set; }

    [Required]
    public int BarberShopId { get; set; }

    public int ServiceId { get; set; }

    public List<int>? ServiceIds { get; set; }

    [StringLength(500)]
    public string? Notes { get; set; }

    public string? PaymentMethod { get; set; }

    public string? HoldToken { get; set; }
}

public class AppointmentRescheduleDto
{
    [Required]
    public string AppointmentDate { get; set; } = string.Empty;

    [Required]
    public string AppointmentTime { get; set; } = string.Empty;

    public int? BarberId { get; set; }
}

public class AppointmentCheckInDto
{
    public string? BookingCode { get; set; }
}

public class PixChargeDto
{
    public int AppointmentId { get; set; }
    public string BookingCode { get; set; } = string.Empty;
    public decimal OriginalPrice { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal FinalPrice { get; set; }
    public string PaymentStatus { get; set; } = string.Empty;
    public string PixCopyPastePayload { get; set; } = string.Empty;
    public DateTime ExpiresAtUtc { get; set; }
}
