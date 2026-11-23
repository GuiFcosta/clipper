using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Entities;

public class SlotHold
{
    [Key]
    public int Id { get; set; }

    [Required, StringLength(64)]
    public string HoldToken { get; set; } = string.Empty;

    [Required]
    public int BarberId { get; set; }
    public Barber Barber { get; set; } = null!;

    [Required]
    public int BarberShopId { get; set; }

    [Required]
    public DateOnly Date { get; set; }

    [Required]
    public TimeSpan StartTime { get; set; }

    [Required]
    public TimeSpan EndTime { get; set; }

    [Required]
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    [Required]
    public DateTime ExpiresAtUtc { get; set; }

    public string? CustomerSessionId { get; set; }
}
