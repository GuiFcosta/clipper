using Clipper.Api.Models.Dto.Barber;
using Clipper.Api.Models.Entities;

namespace Clipper.Api.Interfaces;

public interface IBarberRepository
{
    Task<IEnumerable<Barber>> GetAllBarbers();
    Task<IEnumerable<Barber>> GetAllBarbersFromBarberShop(int barberShopId);
    Task<Barber?> GetBarberById(int id);
    Task<Barber?> GetBarberByUserId(string applicationUserId);
    Task<Barber?> GetBarberByInviteToken(string inviteToken);
    Task<BarberDashboardDto> GetBarberDashboardMetricsAsync(int barberId, DateOnly? fromDate = null, DateOnly? toDate = null);
    Task CreateBarber(Barber barber);
    Task UpdateBarber(Barber barber);
    Task DeleteBarber(int id);
}
