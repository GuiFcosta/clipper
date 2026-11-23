using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Entities;

public class Customer
{
    [Key]
    public int Id { get; set; }

    [Required, StringLength(50)]
    public string Name { get; set; } = null!;

    [Required, StringLength(15)]
    public string PhoneNumber { get; set; } = null!;

    [Required, StringLength(50)]
    public string Email { get; set; } = null!;

    // Nullable to support Guest Checkout and Walk-in manual appointments without an ApplicationUser account
    [StringLength(450)]
    public string? ApplicationUserId { get; set; }
    public ApplicationUser? ApplicationUser { get; set; }

    public bool IsGuest { get; set; } = false;

    // List of appointments for the customer
    public ICollection<Appointment>? Appointments { get; set; } = new List<Appointment>();
}
