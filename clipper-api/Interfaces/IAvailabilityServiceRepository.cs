using Clipper.Api.Models.Entities;

namespace Clipper.Api.Interfaces;

public interface IAvailabilityServiceRepository
{
    // 1. Search for the barber's working hours on THAT day of the week
    Task<BarberSchedule?> GetBarberScheduleAsync(int barberId, DayOfWeek dayOfWeek);

    // 2. Search for appointments for THAT date
    Task<IEnumerable<Appointment>> GetBarberAppointmentsAsync(int barberId, DateOnly date);

    // 3. Search for existing time blocks for THAT date (including shop-wide & recurring blocks)
    Task<IEnumerable<TimeBlock>> GetBarberTimeBlocksAsync(int barberId, DateOnly date);

    // 4. Slot Holds (temporary checkout reservations)
    Task<IEnumerable<SlotHold>> GetActiveSlotHoldsAsync(int barberId, DateOnly date, DateTime nowUtc) =>
        Task.FromResult(Enumerable.Empty<SlotHold>());

    Task<SlotHold?> GetSlotHoldByTokenAsync(string holdToken) =>
        Task.FromResult<SlotHold?>(null);

    Task<SlotHold> CreateSlotHoldAsync(SlotHold hold) =>
        Task.FromResult(hold);

    Task DeleteSlotHoldAsync(SlotHold hold) =>
        Task.CompletedTask;
}
