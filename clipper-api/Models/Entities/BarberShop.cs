using System.ComponentModel.DataAnnotations;
using Clipper.Api.Models.Enums;

namespace Clipper.Api.Models.Entities
{
    public class BarberShop
    {
        [Key]
        public int Id { get; set; }

        [Required, StringLength(50)]
        public string Name { get; set; } = string.Empty;

        [Required, StringLength(100)]
        public string Address { get; set; } = string.Empty;

        [StringLength(100)]
        public string Neighborhood { get; set; } = string.Empty;

        [StringLength(100)]
        public string City { get; set; } = string.Empty;

        [Required, StringLength(15)]
        public string PhoneNumber { get; set; } = string.Empty;

        [Required, StringLength(50)]
        public string Email { get; set; } = string.Empty;

        public StyleCategory StyleCategory { get; set; } = StyleCategory.Classic;

        [StringLength(100)]
        public string StyleTag { get; set; } = string.Empty;

        [StringLength(500)]
        public string Description { get; set; } = string.Empty;

        public TimeSpan OpeningTime { get; set; } = new(9, 0, 0);

        public TimeSpan ClosingTime { get; set; } = new(20, 0, 0);

        public bool AcceptsCash { get; set; } = true;
        public bool AcceptsMbWay { get; set; } = true;
        public bool AcceptsPix { get; set; } = true;

        [StringLength(100)]
        public string Latitude { get; set; } = string.Empty;

        [StringLength(100)]
        public string Longitude { get; set; } = string.Empty;

        [StringLength(500)]
        public string ImageUrl { get; set; } = string.Empty;

        public ICollection<string>? ImageUrls { get; set; } = [];

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ICollection<Barber>? Barbers { get; set; } = [];

        public ICollection<Service>? Services { get; set; } = [];

        public ICollection<Review>? Reviews { get; set; } = [];
    }
}
