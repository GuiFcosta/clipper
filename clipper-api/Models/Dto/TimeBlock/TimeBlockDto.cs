using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Dto.TimeBlock;

public class TimeBlockDto
{
    public int Id { get; set; }
    public int? BarberId { get; set; }
    public int? BarberShopId { get; set; }
    public bool IsWholeShop => !BarberId.HasValue && BarberShopId.HasValue;
    public DateTime StartDateTime { get; set; }
    public DateTime EndDateTime { get; set; }
    public string Reason { get; set; } = string.Empty;
    public bool IsRecurring { get; set; }
    public ICollection<DayOfWeek> RecurringDays { get; set; } = [];
}

public class TimeBlockCreateDto
{
    public int? BarberId { get; set; }

    public int? BarberShopId { get; set; }

    [Required]
    public DateTime StartDateTime { get; set; }

    [Required]
    public DateTime EndDateTime { get; set; }

    [Required, StringLength(200)]
    public string Reason { get; set; } = string.Empty;

    public bool IsRecurring { get; set; } = false;

    public ICollection<DayOfWeek>? RecurringDays { get; set; } = [];
}
