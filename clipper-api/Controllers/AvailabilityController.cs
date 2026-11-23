using Clipper.Api.Common;
using Clipper.Api.Models.Dto.Availability;
using Clipper.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clipper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AvailabilityController(IAvailabilityService availabilityService) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TimeSpan>>> GetAvailableTimeSlots(
        [FromQuery] int barberId,
        [FromQuery] DateOnly date,
        [FromQuery] int? serviceId = null,
        [FromQuery] List<int>? serviceIds = null,
        [FromQuery] int? durationMinutes = null)
    {
        var result = await availabilityService.GetAvailableSlotsAsync(
            barberId,
            date,
            serviceId,
            serviceIds,
            durationMinutes);

        if (result.IsFailure)
            return result.ToProblemDetails(this);

        return Ok(result.Value);
    }

    [AllowAnonymous]
    [HttpPost("hold")]
    public async Task<ActionResult<SlotHoldResponseDto>> HoldSlot([FromBody] SlotHoldRequestDto dto)
    {
        var result = await availabilityService.HoldSlotAsync(dto);
        if (result.IsFailure)
            return result.ToProblemDetails(this);

        return Ok(result.Value);
    }

    [AllowAnonymous]
    [HttpDelete("hold/{holdToken}")]
    public async Task<IActionResult> ReleaseSlotHold(string holdToken)
    {
        var result = await availabilityService.ReleaseSlotHoldAsync(holdToken);
        if (result.IsFailure)
            return result.ToProblemDetails(this);

        return NoContent();
    }
}
