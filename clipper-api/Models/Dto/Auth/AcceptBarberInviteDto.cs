using System.ComponentModel.DataAnnotations;

namespace Clipper.Api.Models.Dto.Auth;

public class AcceptBarberInviteDto
{
    [Required]
    public string InviteToken { get; set; } = string.Empty;

    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, StringLength(100, MinimumLength = 6)]
    public string Password { get; set; } = string.Empty;

    [Required, Compare(nameof(Password))]
    public string ConfirmPassword { get; set; } = string.Empty;

    public string? PhoneNumber { get; set; }
}
