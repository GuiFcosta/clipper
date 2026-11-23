namespace Clipper.Api.Models.Dto.BarberShopDto;

public class BsCreateDto
{
    public string Name { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Neighborhood { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string StyleCategory { get; set; } = "Classic";
    public string StyleTag { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string OpeningTime { get; set; } = "09:00";
    public string ClosingTime { get; set; } = "20:00";
    public bool AcceptsCash { get; set; } = true;
    public bool AcceptsMbWay { get; set; } = true;
    public bool AcceptsPix { get; set; } = true;
    public string Latitude { get; set; } = string.Empty;
    public string Longitude { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public ICollection<string>? GalleryImages { get; set; } = [];
}
