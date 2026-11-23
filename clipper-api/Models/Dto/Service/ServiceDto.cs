using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Dto.Service;

public class ServiceDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Duration { get; set; }
    public int BufferMinutes { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public bool IsActive { get; set; }
    public ICollection<int> IncludesServiceIds { get; set; } = [];
    public int BarberShopId { get; set; }
}

public class ServiceCreateDto
{
    [Required, StringLength(50)]
    public string Name { get; set; } = string.Empty;

    [Required, Range(1, 240)]
    public int Duration { get; set; }

    [Range(0, 60)]
    public int BufferMinutes { get; set; } = 0;

    [Required, StringLength(300)]
    public string Description { get; set; } = string.Empty;

    [Required, Range(0.01, 10000)]
    public decimal Price { get; set; }

    public bool IsActive { get; set; } = true;

    public ICollection<int>? IncludesServiceIds { get; set; } = [];

    public int? BarberShopId { get; set; }
}
