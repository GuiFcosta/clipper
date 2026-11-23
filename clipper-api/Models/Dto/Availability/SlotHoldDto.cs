using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Dto.Availability;

public class SlotHoldRequestDto
{
    [Required]
    public int BarberId { get; set; }

    public int? BarberShopId { get; set; }

    [Required]
    public DateOnly Date { get; set; }

    [Required]
    public string StartTime { get; set; } = string.Empty; // "HH:mm"

    public int? ServiceId { get; set; }

    public List<int>? ServiceIds { get; set; }

    public int? DurationMinutes { get; set; }

    public int HoldDurationSeconds { get; set; } = 300; // Default 5 minutes (05:00)

    public string? CustomerSessionId { get; set; }
}

public class SlotHoldResponseDto
{
    public string HoldToken { get; set; } = string.Empty;
    public int BarberId { get; set; }
    public int BarberShopId { get; set; }
    public DateOnly Date { get; set; }
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public int RemainingSeconds { get; set; }
}
