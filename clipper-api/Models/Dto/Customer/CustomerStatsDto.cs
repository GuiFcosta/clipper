namespace Clipper.Api.Models.Dto.Customer;

public class CustomerStatsDto
{
    public int CustomerId { get; set; }
    public int CompletedAppointmentsCount { get; set; }
    public int UpcomingAppointmentsCount { get; set; }
    public int CancelledAppointmentsCount { get; set; }
    public int AverageFrequencyDays { get; set; }
    public int EstimatedTimeSavedMinutes { get; set; }
    public decimal TotalSpent { get; set; }
}

public class QuickRebookItemDto
{
    public int BarberShopId { get; set; }
    public string BarberShopName { get; set; } = string.Empty;
    public string BarberShopNeighborhood { get; set; } = string.Empty;
    public string BarberShopImageUrl { get; set; } = string.Empty;
    public int BarberId { get; set; }
    public string BarberName { get; set; } = string.Empty;
    public string BarberBench { get; set; } = string.Empty;
    public int ServiceId { get; set; }
    public string ServiceName { get; set; } = string.Empty;
    public decimal ServicePrice { get; set; }
    public int ServiceDuration { get; set; }
    public string LastVisitedDate { get; set; } = string.Empty;
    public string NextAvailableDate { get; set; } = string.Empty;
    public IReadOnlyList<string> NextAvailableSlots { get; set; } = [];
}
