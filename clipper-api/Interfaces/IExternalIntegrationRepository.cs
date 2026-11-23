using Clipper.Api.Models.Entities;

namespace Clipper.Api.Interfaces;

public interface IExternalIntegrationRepository
{
    Task<IEnumerable<ExternalIntegration>> GetByBarberShopAsync(int barberShopId);
    Task<ExternalIntegration?> GetByIdAsync(int id);
    Task<ExternalIntegration> CreateAsync(ExternalIntegration integration);
    Task UpdateAsync(ExternalIntegration integration);
    Task DeleteAsync(ExternalIntegration integration);
}
