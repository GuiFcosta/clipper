namespace Clipper.Api.Models.Dto.BarberShopDto;

public class BarberShopDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Neighborhood { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string StyleCategory { get; set; } = string.Empty;
    public string StyleTag { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Bio { get; set; } = string.Empty;
    public string OpeningTime { get; set; } = string.Empty;
    public string ClosingTime { get; set; } = string.Empty;
    public string OpenUntil { get; set; } = string.Empty;
    public bool AcceptsCash { get; set; } = false;
    public bool AcceptsMbWay { get; set; } = false;
    public bool AcceptsPix { get; set; } = true;
    public string Latitude { get; set; } = string.Empty;
    public string Longitude { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public ICollection<string>? GalleryImages { get; set; } = [];
    public ICollection<int>? BarbersIds { get; set; } = [];
    public double AverageRating { get; set; }
    public int TotalReviews { get; set; }
}
