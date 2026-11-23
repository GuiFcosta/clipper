using Clipper.Api.Data;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Entities;
using Microsoft.EntityFrameworkCore;

namespace Clipper.Api.Repositories;

public class ExternalIntegrationRepository(ApplicationDbContext context) : IExternalIntegrationRepository
{
    public async Task<IEnumerable<ExternalIntegration>> GetByBarberShopAsync(int barberShopId)
    {
        return await context.ExternalIntegrations
            .IgnoreQueryFilters()
            .Where(ei => ei.BarberShopId == barberShopId)
            .OrderByDescending(ei => ei.CreatedAtUtc)
            .ToListAsync();
    }

    public async Task<ExternalIntegration?> GetByIdAsync(int id)
    {
        return await context.ExternalIntegrations
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(ei => ei.Id == id);
    }

    public async Task<ExternalIntegration> CreateAsync(ExternalIntegration integration)
    {
        context.ExternalIntegrations.Add(integration);
        await context.SaveChangesAsync();
        return integration;
    }

    public async Task UpdateAsync(ExternalIntegration integration)
    {
        context.ExternalIntegrations.Update(integration);
        await context.SaveChangesAsync();
    }

    public async Task DeleteAsync(ExternalIntegration integration)
    {
        context.ExternalIntegrations.Remove(integration);
        await context.SaveChangesAsync();
    }
}
