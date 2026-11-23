using System.ComponentModel.DataAnnotations;
using Clipper.Api.Models.Enums;
using Microsoft.EntityFrameworkCore;

namespace Clipper.Api.Models.Entities;

public class Appointment
{
    [Key]
    public int Id { get; set; }

    // When is the appointment scheduled for
    [Required]
    public DateTime StartTime { get; set; }

    public int TotalDurationMinutes { get; set; }

    [Required]
    public DateTime EndTime => StartTime.AddMinutes(
        TotalDurationMinutes > 0
            ? TotalDurationMinutes
            : (AppointmentServices is { Count: > 0 }
                ? AppointmentServices.Sum(x => x.DurationMinutes > 0 ? x.DurationMinutes : (x.Service?.Duration ?? 0))
                : (Service?.Duration ?? 0)));

    // Who is attending
    [Required]
    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    // Who is providing the service
    [Required]
    public int BarberId { get; set; }
    public Barber Barber { get; set; } = null!;

    // Where is the service being provided
    [Required]
    public int BarberShopId { get; set; }
    public BarberShop BarberShop { get; set; } = null!;

    // Primary service (backward compatibility)
    [Required]
    public int ServiceId { get; set; }
    public Service Service { get; set; } = null!;

    // N:N services for multi-service bookings
    public ICollection<AppointmentServiceItem> AppointmentServices { get; set; } = new List<AppointmentServiceItem>();

    [Required]
    public AppointmentStatus Status { get; set; }

    [StringLength(500)]
    public string? Notes { get; set; }

    [StringLength(20)]
    public string BookingCode { get; set; } = string.Empty;

    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.Bench;

    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.PayAtVenue;

    [Precision(18, 2)]
    public decimal OriginalPrice { get; set; }

    [Precision(18, 2)]
    public decimal DiscountAmount { get; set; }

    [Precision(18, 2)]
    public decimal FinalPrice { get; set; }

    [StringLength(500)]
    public string? PixQrCodePayload { get; set; }

    public DateTime? CheckedInAtUtc { get; set; }
}
