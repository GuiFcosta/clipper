namespace Clipper.Api.Models.Dto.BarberShopDto;

public class BarberShopRadarFilterDto
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 12;
    public string? Search { get; set; }
    public string? Service { get; set; }
    public string? Category { get; set; }
    public double? MinRating { get; set; }
    public bool? OpenLate { get; set; }
    public bool? AcceptsPix { get; set; }
    public bool? LiveOnly { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    public double? RadiusKm { get; set; }
    public string? SortBy { get; set; } // "slot", "distance", "rating"
}

public class BarberShopRadarResponseDto
{
    public IReadOnlyList<BarberShopRadarItemDto> Items { get; set; } = [];
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
    public int TotalAvailableSlotsToday { get; set; }
    public int TotalAvailableBenchesNow { get; set; }
}

public class BarberShopRadarItemDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Neighborhood { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string StyleCategory { get; set; } = string.Empty;
    public string StyleTag { get; set; } = string.Empty;
    public string Bio { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public IReadOnlyList<string> GalleryImages { get; set; } = [];
    public string OpeningTime { get; set; } = string.Empty;
    public string ClosingTime { get; set; } = string.Empty;
    public string OpenUntil { get; set; } = string.Empty;
    public bool AcceptsPix { get; set; }
    public bool AcceptsCash { get; set; }
    public bool AcceptsMbWay { get; set; }
    public string Latitude { get; set; } = string.Empty;
    public string Longitude { get; set; } = string.Empty;
    public double? DistanceKm { get; set; }
    public double AverageRating { get; set; }
    public int TotalReviews { get; set; }
    public decimal StartingPrice { get; set; }
    public IReadOnlyList<string> NextSlots { get; set; } = [];
    public int TotalAvailableSlotsToday { get; set; }
    public int AvailableBenches { get; set; }
    public int? PrimaryBarberId { get; set; }
    public string? PrimaryBarberName { get; set; }
    public int? PrimaryServiceId { get; set; }
    public string? PrimaryServiceName { get; set; }
}
