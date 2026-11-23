using System.Security.Cryptography;
using System.Text;
using Clipper.Api.Common;
using Clipper.Api.Constants;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.ExternalIntegration;
using Clipper.Api.Models.Entities;

namespace Clipper.Api.Services;

public interface IExternalIntegrationService
{
    Task<Result<IEnumerable<ExternalIntegrationDto>>> GetByBarberShopAsync(int? barberShopId = null);
    Task<Result<ExternalIntegrationDto>> CreateAsync(ExternalIntegrationCreateDto dto);
    Task<Result<ExternalIntegrationDto>> RotateApiKeyAsync(int id);
    Task<Result<int>> SyncExternalAvailabilityAsync(int id, ExternalAvailabilitySyncDto dto);
    Task<Result> DeleteAsync(int id);
}

public class ExternalIntegrationService(
    IExternalIntegrationRepository repository,
    IBarberShopRepository barberShopRepository,
    IBarberRepository barberRepository,
    ITimeBlockRepository timeBlockRepository,
    ICurrentUserService currentUserService) : IExternalIntegrationService
{
    public async Task<Result<IEnumerable<ExternalIntegrationDto>>> GetByBarberShopAsync(int? barberShopId = null)
    {
        var targetShopId = currentUserService.IsAdmin()
            ? (barberShopId ?? currentUserService.GetBarberShopId())
            : currentUserService.GetBarberShopId();

        if (!targetShopId.HasValue)
            return Result.Failure<IEnumerable<ExternalIntegrationDto>>(Error.Validation("ExternalIntegration.BarberShopRequired", "A valid BarberShopId is required."));

        if (!currentUserService.IsAdmin() && currentUserService.GetBarberShopId() != targetShopId.Value)
            return Result.Failure<IEnumerable<ExternalIntegrationDto>>(Error.Forbidden("ExternalIntegration.Forbidden", "You can only view integrations for your own BarberShop."));

        var items = await repository.GetByBarberShopAsync(targetShopId.Value);
        return Result.Success(items.Select(x => ToDto(x)));
    }

    public async Task<Result<ExternalIntegrationDto>> CreateAsync(ExternalIntegrationCreateDto dto)
    {
        var targetShopId = currentUserService.IsAdmin()
            ? (dto.BarberShopId ?? currentUserService.GetBarberShopId())
            : currentUserService.GetBarberShopId();

        if (!targetShopId.HasValue)
            return Result.Failure<ExternalIntegrationDto>(Error.Validation("ExternalIntegration.BarberShopRequired", "A valid BarberShopId is required."));

        if (!currentUserService.IsAdmin() &&
            (!currentUserService.IsInRole(UserRoles.BarberShopOwner) || currentUserService.GetBarberShopId() != targetShopId.Value))
        {
            return Result.Failure<ExternalIntegrationDto>(Error.Forbidden("ExternalIntegration.Forbidden", "Only the BarberShopOwner or Admin can create external integrations."));
        }

        if (!await barberShopRepository.ExistsAsync(targetShopId.Value))
            return Result.Failure<ExternalIntegrationDto>(Error.NotFound("BarberShop.NotFound", $"BarberShop with ID {targetShopId.Value} was not found."));

        var (plainKey, prefix, hash) = GenerateApiKey();

        var entity = new ExternalIntegration
        {
            BarberShopId = targetShopId.Value,
            Name = dto.Name,
            Provider = string.IsNullOrWhiteSpace(dto.Provider) ? "CustomWebhook" : dto.Provider,
            ApiKeyPrefix = prefix,
            ApiKeyHash = hash,
            WebhookUrl = dto.WebhookUrl,
            WebhookSecret = dto.WebhookSecret,
            NotifyOnAppointmentCreated = dto.NotifyOnAppointmentCreated,
            NotifyOnAppointmentCancelled = dto.NotifyOnAppointmentCancelled,
            NotifyOnAppointmentCheckedIn = dto.NotifyOnAppointmentCheckedIn,
            SyncExternalAvailability = dto.SyncExternalAvailability,
            ExternalCalendarId = dto.ExternalCalendarId,
            IsActive = true,
            CreatedAtUtc = DateTime.UtcNow
        };

        var created = await repository.CreateAsync(entity);
        return Result.Success(ToDto(created, plainKey));
    }

    public async Task<Result<ExternalIntegrationDto>> RotateApiKeyAsync(int id)
    {
        var existing = await repository.GetByIdAsync(id);
        if (existing == null)
            return Result.Failure<ExternalIntegrationDto>(Error.NotFound("ExternalIntegration.NotFound", $"Integration with ID {id} was not found."));

        if (!CanManageIntegration(existing))
            return Result.Failure<ExternalIntegrationDto>(Error.Forbidden("ExternalIntegration.Forbidden", "You are not authorized to rotate this integration's API Key."));

        var (plainKey, prefix, hash) = GenerateApiKey();
        existing.ApiKeyPrefix = prefix;
        existing.ApiKeyHash = hash;

        await repository.UpdateAsync(existing);
        return Result.Success(ToDto(existing, plainKey));
    }

    public async Task<Result<int>> SyncExternalAvailabilityAsync(int id, ExternalAvailabilitySyncDto dto)
    {
        var existing = await repository.GetByIdAsync(id);
        if (existing == null)
            return Result.Failure<int>(Error.NotFound("ExternalIntegration.NotFound", $"Integration with ID {id} was not found."));

        if (!CanManageIntegration(existing))
            return Result.Failure<int>(Error.Forbidden("ExternalIntegration.Forbidden", "You are not authorized to sync availability for this integration."));

        var barber = await barberRepository.GetBarberById(dto.BarberId);
        if (barber == null || barber.BarberShopId != existing.BarberShopId)
            return Result.Failure<int>(Error.Validation("ExternalIntegration.BarberMismatch", "The specified barber does not belong to this integration's BarberShop."));

        var importedCount = 0;
        foreach (var slot in dto.BusySlots)
        {
            var startUtc = slot.StartDateTimeUtc.Kind == DateTimeKind.Utc
                ? slot.StartDateTimeUtc
                : DateTime.SpecifyKind(slot.StartDateTimeUtc, DateTimeKind.Utc);
            var endUtc = slot.EndDateTimeUtc.Kind == DateTimeKind.Utc
                ? slot.EndDateTimeUtc
                : DateTime.SpecifyKind(slot.EndDateTimeUtc, DateTimeKind.Utc);

            if (startUtc >= endUtc)
                continue;

            await timeBlockRepository.CreateAsync(new TimeBlock
            {
                BarberId = barber.Id,
                BarberShopId = existing.BarberShopId,
                StartDateTime = startUtc,
                EndDateTime = endUtc,
                Reason = $"[{existing.Provider}] {slot.Reason}"
            });
            importedCount++;
        }

        existing.LastSyncedAtUtc = DateTime.UtcNow;
        await repository.UpdateAsync(existing);

        return Result.Success(importedCount);
    }

    public async Task<Result> DeleteAsync(int id)
    {
        var existing = await repository.GetByIdAsync(id);
        if (existing == null)
            return Result.Failure(Error.NotFound("ExternalIntegration.NotFound", $"Integration with ID {id} was not found."));

        if (!CanManageIntegration(existing))
            return Result.Failure(Error.Forbidden("ExternalIntegration.Forbidden", "You are not authorized to delete this integration."));

        await repository.DeleteAsync(existing);
        return Result.Success();
    }

    private bool CanManageIntegration(ExternalIntegration integration) =>
        currentUserService.IsAdmin() ||
        (currentUserService.IsInRole(UserRoles.BarberShopOwner) && currentUserService.GetBarberShopId() == integration.BarberShopId);

    private static (string PlainKey, string Prefix, string Hash) GenerateApiKey()
    {
        var bytes = RandomNumberGenerator.GetBytes(24);
        var secretPart = Convert.ToHexString(bytes).ToLowerInvariant();
        var plainKey = $"clp_live_{secretPart}";
        var prefix = plainKey[..16];
        var hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(plainKey));
        var hash = Convert.ToHexString(hashBytes);
        return (plainKey, prefix, hash);
    }

    private static ExternalIntegrationDto ToDto(ExternalIntegration entity, string? plainTextApiKey = null) => new()
    {
        Id = entity.Id,
        BarberShopId = entity.BarberShopId,
        Name = entity.Name,
        Provider = entity.Provider,
        ApiKeyPrefix = entity.ApiKeyPrefix,
        PlainTextApiKey = plainTextApiKey,
        WebhookUrl = entity.WebhookUrl,
        NotifyOnAppointmentCreated = entity.NotifyOnAppointmentCreated,
        NotifyOnAppointmentCancelled = entity.NotifyOnAppointmentCancelled,
        NotifyOnAppointmentCheckedIn = entity.NotifyOnAppointmentCheckedIn,
        SyncExternalAvailability = entity.SyncExternalAvailability,
        ExternalCalendarId = entity.ExternalCalendarId,
        IsActive = entity.IsActive,
        CreatedAtUtc = entity.CreatedAtUtc,
        LastSyncedAtUtc = entity.LastSyncedAtUtc
    };
}
