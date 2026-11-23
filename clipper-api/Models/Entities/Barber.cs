using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;

namespace Clipper.Api.Models.Entities;

public class Barber
{
    [Key]
    public int Id { get; set; }

    [Required, StringLength(50)]
    public string Name { get; set; } = null!;

    [Required, StringLength(15)]
    public string PhoneNumber { get; set; } = null!;

    [Required, StringLength(50)]
    public string Email { get; set; } = null!;

    [Required, StringLength(9)]
    public string Nif { get; set; } = null!;

    [Required, StringLength(100)]
    public string Address { get; set; } = null!;

    [StringLength(40)]
    public string Bench { get; set; } = string.Empty;

    public ICollection<string>? Specialties { get; set; } = [];

    [StringLength(500)]
    public string AvatarUrl { get; set; } = string.Empty;

    public bool IsOnline { get; set; } = true;

    [Precision(5, 2)]
    public decimal CommissionPercentage { get; set; } = 50m;

    // Link to the ApplicationUser for authentication and authorization (nullable while pending invite acceptance)
    [StringLength(450)]
    public string? ApplicationUserId { get; set; }
    public ApplicationUser? ApplicationUser { get; set; }

    [StringLength(200)]
    public string? InviteToken { get; set; }
    public DateTime? InviteExpiresAtUtc { get; set; }

    // Not required, as a barber might not be assigned to a barber shop yet
    public int? BarberShopId { get; set; }
    [JsonIgnore]
    public BarberShop? BarberShop { get; set; }

    // Barber's schedule
    public ICollection<BarberSchedule>? BarberSchedule { get; set; } = new List<BarberSchedule>();

    // List of time blocks for the barber
    public ICollection<TimeBlock>? TimeBlocks { get; set; } = new List<TimeBlock>();

    // List of appointments for the barber
    public ICollection<Appointment>? Appointments { get; set; } = new List<Appointment>();

    // List of reviews for the barber
    public ICollection<Review>? Reviews { get; set; } = new List<Review>();
}
