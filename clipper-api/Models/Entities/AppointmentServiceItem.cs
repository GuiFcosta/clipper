using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace Clipper.Api.Models.Entities;

public class AppointmentServiceItem
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int AppointmentId { get; set; }
    public Appointment Appointment { get; set; } = null!;

    [Required]
    public int ServiceId { get; set; }
    public Service Service { get; set; } = null!;

    public int DurationMinutes { get; set; }

    [Precision(18, 2)]
    public decimal Price { get; set; }
}
