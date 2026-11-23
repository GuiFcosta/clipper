namespace Clipper.Api.Models.Dto.Barber;

public class BarberDto
{
    public int Id { get; set; }
    public string Name { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string PhoneNumber { get; set; } = null!;
    public string Nif { get; set; } = null!;
    public string Address { get; set; } = null!;
    public string Bench { get; set; } = string.Empty;
    public ICollection<string> Specialties { get; set; } = [];
    public ICollection<string> Tags { get; set; } = [];
    public string AvatarUrl { get; set; } = string.Empty;
    public bool IsOnline { get; set; } = true;
    public decimal CommissionPercentage { get; set; } = 50m;
    public int CompletedCutsCount { get; set; }
    public int? BarberShopId { get; set; }
    public double AverageRating { get; set; }
    public int TotalReviews { get; set; }
    public bool HasPendingInvite { get; set; }
}

public class BarberOnlineStatusDto
{
    public bool IsOnline { get; set; }
}

public class BarberInviteDto
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string Nif { get; set; } = "000000000";
    public string Address { get; set; } = string.Empty;
    public string Bench { get; set; } = string.Empty;
    public ICollection<string>? Specialties { get; set; } = [];
    public string AvatarUrl { get; set; } = string.Empty;
    public decimal CommissionPercentage { get; set; } = 50m;
    public int? BarberShopId { get; set; }
}

public class BarberInviteResponseDto
{
    public int BarberId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public int BarberShopId { get; set; }
    public string InviteToken { get; set; } = string.Empty;
    public DateTime ExpiresAtUtc { get; set; }
}

public class BarberDashboardDto
{
    public int BarberId { get; set; }
    public string BarberName { get; set; } = string.Empty;
    public string Bench { get; set; } = string.Empty;
    public bool IsOnline { get; set; }
    public DateOnly? FromDate { get; set; }
    public DateOnly? ToDate { get; set; }
    public int CompletedAppointmentsCount { get; set; }
    public int ConfirmedAppointmentsCount { get; set; }
    public int InChairAppointmentsCount { get; set; }
    public decimal RevenueGenerated { get; set; }
    public decimal CommissionPercentage { get; set; }
    public decimal AccumulatedCommission { get; set; }
    public double AverageRating { get; set; }
    public int TotalReviews { get; set; }
}
