using Clipper.Api.Common;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;

namespace Clipper.Api.Interfaces;

public interface IAppointmentRepository
{
    Task<Appointment?> GetAppointmentById(int id);
    Task<Appointment?> GetAppointmentByBookingCode(string bookingCode);
    Task<PagedResult<Appointment>> GetPagedAppointments(
        int page,
        int pageSize,
        int? barberShopId = null,
        int? barberId = null,
        int? customerId = null,
        DateOnly? date = null,
        AppointmentStatus? status = null,
        DateOnly? fromDate = null,
        DateOnly? toDate = null);
    Task<IEnumerable<Appointment>> GetByBarberAndDate(int barberId, DateOnly date);
    Task<IEnumerable<Appointment>> GetByBarberAndDateRange(int barberId, DateOnly? fromDate, DateOnly? toDate) =>
        Task.FromResult(Enumerable.Empty<Appointment>());
    Task<IEnumerable<Appointment>> GetByCustomer(int customerId);
    Task<Service?> GetServiceById(int serviceId);
    Task<IEnumerable<Service>> GetServicesByIds(IEnumerable<int> serviceIds) =>
        Task.FromResult(Enumerable.Empty<Service>());
    Task<HashSet<int>> GetReviewedAppointmentIdsAsync(IEnumerable<int> appointmentIds) =>
        Task.FromResult(new HashSet<int>());
    Task<Dictionary<int, int>> GetCustomerCompletedCountsAsync(IEnumerable<int> customerIds) =>
        Task.FromResult(new Dictionary<int, int>());
    Task<Appointment> CreateAppointment(Appointment appointment);
    Task UpdateAppointment(Appointment appointment);
}
