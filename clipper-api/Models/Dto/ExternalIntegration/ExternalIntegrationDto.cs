using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Dto.ExternalIntegration;

public class ExternalIntegrationDto
{
    public int Id { get; set; }
    public int BarberShopId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Provider { get; set; } = string.Empty;
    public string ApiKeyPrefix { get; set; } = string.Empty;
    public string? PlainTextApiKey { get; set; } // Returned only once upon creation/rotation
    public string? WebhookUrl { get; set; }
    public bool NotifyOnAppointmentCreated { get; set; }
    public bool NotifyOnAppointmentCancelled { get; set; }
    public bool NotifyOnAppointmentCheckedIn { get; set; }
    public bool SyncExternalAvailability { get; set; }
    public string? ExternalCalendarId { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? LastSyncedAtUtc { get; set; }
}

public class ExternalIntegrationCreateDto
{
    public int? BarberShopId { get; set; }

    [Required, StringLength(60)]
    public string Name { get; set; } = string.Empty;

    [StringLength(40)]
    public string Provider { get; set; } = "CustomWebhook";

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
}

public class ExternalAvailabilitySyncDto
{
    public int BarberId { get; set; }
    public List<ExternalBusySlotDto> BusySlots { get; set; } = [];
}

public class ExternalBusySlotDto
{
    [Required]
    public DateTime StartDateTimeUtc { get; set; }

    [Required]
    public DateTime EndDateTimeUtc { get; set; }

    [StringLength(200)]
    public string Reason { get; set; } = "External Calendar Busy";
}
