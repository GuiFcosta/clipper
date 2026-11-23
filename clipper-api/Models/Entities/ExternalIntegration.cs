using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Entities;

public class ExternalIntegration
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int BarberShopId { get; set; }
    public BarberShop BarberShop { get; set; } = null!;

    [Required, StringLength(60)]
    public string Name { get; set; } = string.Empty;

    [Required, StringLength(40)]
    public string Provider { get; set; } = "CustomWebhook"; // CustomWebhook, GoogleCalendar, etc.

    [Required, StringLength(128)]
    public string ApiKeyPrefix { get; set; } = string.Empty;

    [Required, StringLength(256)]
    public string ApiKeyHash { get; set; } = string.Empty;

    [StringLength(500)]
    public string? WebhookUrl { get; set; }

    [StringLength(128)]
    public string? WebhookSecret { get; set; }

    public bool NotifyOnAppointmentCreated { get; set; } = true;
    public bool NotifyOnAppointmentCancelled { get; set; } = true;
    public bool NotifyOnAppointmentCheckedIn { get; set; } = true;
    public bool SyncExternalAvailability { get; set; } = false;

    [StringLength(256)]
    public string? ExternalCalendarId { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? LastSyncedAtUtc { get; set; }
}
