using Clipper.Api.Common;
using Clipper.Api.Constants;
using Clipper.Api.Models.Dto.ExternalIntegration;
using Clipper.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clipper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = $"{UserRoles.Admin},{UserRoles.BarberShopOwner}")]
public class ExternalIntegrationController(IExternalIntegrationService integrationService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ExternalIntegrationDto>>> GetIntegrations([FromQuery] int? barberShopId = null)
    {
        var result = await integrationService.GetByBarberShopAsync(barberShopId);
        if (result.IsFailure)
            return result.ToProblemDetails(this);

        return Ok(result.Value);
    }

    [HttpPost]
    public async Task<ActionResult<ExternalIntegrationDto>> CreateIntegration([FromBody] ExternalIntegrationCreateDto dto)
    {
        var result = await integrationService.CreateAsync(dto);
        if (result.IsFailure)
            return result.ToProblemDetails(this);

        return Ok(result.Value);
    }

    [HttpPost("{id:int}/rotate-key")]
    public async Task<ActionResult<ExternalIntegrationDto>> RotateApiKey(int id)
    {
        var result = await integrationService.RotateApiKeyAsync(id);
        if (result.IsFailure)
            return result.ToProblemDetails(this);

        return Ok(result.Value);
    }

    [HttpPost("{id:int}/sync-availability")]
    public async Task<ActionResult<object>> SyncExternalAvailability(int id, [FromBody] ExternalAvailabilitySyncDto dto)
    {
        var result = await integrationService.SyncExternalAvailabilityAsync(id, dto);
        if (result.IsFailure)
            return result.ToProblemDetails(this);

        return Ok(new { importedBlocksCount = result.Value });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteIntegration(int id)
    {
        var result = await integrationService.DeleteAsync(id);
        if (result.IsFailure)
            return result.ToProblemDetails(this);

        return NoContent();
    }
}
