using System.Security.Cryptography;
using Clipper.Api.Common;
using Clipper.Api.Constants;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.Barber;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;
using Microsoft.AspNetCore.Identity;

namespace Clipper.Api.Services;

public interface IBarberService
{
    Task<Result<IEnumerable<BarberDto>>> GetAllAsync();
    Task<Result<IEnumerable<BarberDto>>> GetByBarberShopAsync(int barberShopId);
    Task<Result<BarberDto>> GetByIdAsync(int id);
    Task<Result<BarberDto>> GetMeAsync();
    Task<Result<BarberDashboardDto>> GetMyDashboardAsync(DateOnly? fromDate = null, DateOnly? toDate = null);
    Task<Result<BarberDto>> CreateAsync(BarberCreateDto dto);
    Task<Result<BarberInviteResponseDto>> InviteAsync(BarberInviteDto dto);
    Task<Result> UpdateAsync(int id, BarberDto dto);
    Task<Result<BarberDto>> SetOnlineStatusAsync(int id, bool isOnline);
    Task<Result<BarberDto>> SetMyOnlineStatusAsync(bool isOnline);
    Task<Result> DeleteAsync(int id);
}

public class BarberService(
    IBarberRepository repository,
    IBarberShopRepository barberShopRepository,
    UserManager<ApplicationUser> userManager,
    RoleManager<IdentityRole> roleManager,
    ICurrentUserService currentUserService) : IBarberService
{
    public async Task<Result<IEnumerable<BarberDto>>> GetAllAsync()
    {
        var barbers = await repository.GetAllBarbers();
        return Result.Success(barbers.Select(ToDto));
    }

    public async Task<Result<IEnumerable<BarberDto>>> GetByBarberShopAsync(int barberShopId)
    {
        var barbers = await repository.GetAllBarbersFromBarberShop(barberShopId);
        return Result.Success(barbers.Select(ToDto));
    }

    public async Task<Result<BarberDto>> GetByIdAsync(int id)
    {
        var barber = await repository.GetBarberById(id);
        if (barber == null)
            return Result.Failure<BarberDto>(Error.NotFound("Barber.NotFound", $"Barber with ID {id} was not found."));

        return Result.Success(ToDto(barber));
    }

    public async Task<Result<BarberDto>> GetMeAsync()
    {
        var barber = await ResolveCurrentBarberAsync();
        if (barber == null)
            return Result.Failure<BarberDto>(Error.NotFound("Barber.NotFound", "Barber profile not found for current authenticated user."));

        return Result.Success(ToDto(barber));
    }

    public async Task<Result<BarberDashboardDto>> GetMyDashboardAsync(DateOnly? fromDate = null, DateOnly? toDate = null)
    {
        if (fromDate.HasValue && toDate.HasValue && fromDate.Value > toDate.Value)
            return Result.Failure<BarberDashboardDto>(Error.Validation("Barber.InvalidDateRange", "fromDate cannot be after toDate."));

        var barber = await ResolveCurrentBarberAsync();
        if (barber == null)
            return Result.Failure<BarberDashboardDto>(Error.NotFound("Barber.NotFound", "Barber profile not found for current authenticated user."));

        var metrics = await repository.GetBarberDashboardMetricsAsync(barber.Id, fromDate, toDate);
        return Result.Success(metrics);
    }

    public async Task<Result<BarberDto>> CreateAsync(BarberCreateDto dto)
    {
        var targetShopId = currentUserService.IsAdmin()
            ? dto.BarberShopId
            : currentUserService.GetBarberShopId();

        if (!targetShopId.HasValue)
            return Result.Failure<BarberDto>(Error.Validation("Barber.BarberShopRequired", "A valid BarberShopId is required to register a barber."));

        if (!currentUserService.IsAdmin() &&
            (!currentUserService.IsInRole(UserRoles.BarberShopOwner) || currentUserService.GetBarberShopId() != targetShopId.Value))
        {
            return Result.Failure<BarberDto>(Error.Forbidden("Barber.Forbidden", "Only the BarberShopOwner or Admin can register barbers for this shop."));
        }

        if (!await barberShopRepository.ExistsAsync(targetShopId.Value))
            return Result.Failure<BarberDto>(Error.NotFound("BarberShop.NotFound", $"BarberShop with ID {targetShopId.Value} does not exist."));

        var user = new ApplicationUser
        {
            FullName = dto.Name,
            UserName = dto.Email,
            Email = dto.Email,
            PhoneNumber = dto.PhoneNumber,
            BarberShopId = targetShopId.Value,
            StateAccount = StateAccount.Active
        };

        var identityResult = await userManager.CreateAsync(user, dto.Password);
        if (!identityResult.Succeeded)
        {
            var message = string.Join("; ", identityResult.Errors.Select(e => e.Description));
            return Result.Failure<BarberDto>(Error.Validation("Barber.IdentityCreationFailed", message));
        }

        if (!await roleManager.RoleExistsAsync(UserRoles.Barber))
            await roleManager.CreateAsync(new IdentityRole(UserRoles.Barber));

        await userManager.AddToRoleAsync(user, UserRoles.Barber);

        var newBarber = new Barber
        {
            ApplicationUserId = user.Id,
            Name = dto.Name,
            Email = dto.Email,
            PhoneNumber = dto.PhoneNumber,
            Nif = dto.Nif,
            Address = dto.Address,
            Bench = dto.Bench,
            Specialties = dto.Specialties?.ToList() ?? [],
            AvatarUrl = dto.AvatarUrl,
            IsOnline = dto.IsOnline,
            CommissionPercentage = dto.CommissionPercentage,
            BarberShopId = targetShopId.Value
        };

        try
        {
            await repository.CreateBarber(newBarber);
            return Result.Success(ToDto(newBarber));
        }
        catch (Exception)
        {
            await userManager.DeleteAsync(user);
            throw;
        }
    }

    public async Task<Result<BarberInviteResponseDto>> InviteAsync(BarberInviteDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email))
            return Result.Failure<BarberInviteResponseDto>(Error.Validation("Barber.InvalidInvite", "Name and Email are required to invite a barber."));

        var targetShopId = currentUserService.IsAdmin()
            ? (dto.BarberShopId ?? currentUserService.GetBarberShopId())
            : currentUserService.GetBarberShopId();

        if (!targetShopId.HasValue)
            return Result.Failure<BarberInviteResponseDto>(Error.Validation("Barber.BarberShopRequired", "A valid BarberShopId is required to invite a barber."));

        if (!currentUserService.IsAdmin() &&
            (!currentUserService.IsInRole(UserRoles.BarberShopOwner) || currentUserService.GetBarberShopId() != targetShopId.Value))
        {
            return Result.Failure<BarberInviteResponseDto>(Error.Forbidden("Barber.Forbidden", "Only the BarberShopOwner or Admin can invite barbers for this shop."));
        }

        if (!await barberShopRepository.ExistsAsync(targetShopId.Value))
            return Result.Failure<BarberInviteResponseDto>(Error.NotFound("BarberShop.NotFound", $"BarberShop with ID {targetShopId.Value} does not exist."));

        var tokenBytes = RandomNumberGenerator.GetBytes(24);
        var inviteToken = Convert.ToHexString(tokenBytes);
        var expiresAtUtc = DateTime.UtcNow.AddDays(7);

        var invitedBarber = new Barber
        {
            ApplicationUserId = null,
            Name = dto.Name,
            Email = dto.Email,
            PhoneNumber = string.IsNullOrWhiteSpace(dto.PhoneNumber) ? "000000000" : dto.PhoneNumber,
            Nif = string.IsNullOrWhiteSpace(dto.Nif) ? "000000000" : dto.Nif,
            Address = string.IsNullOrWhiteSpace(dto.Address) ? "Pending setup" : dto.Address,
            Bench = dto.Bench,
            Specialties = dto.Specialties?.ToList() ?? [],
            AvatarUrl = dto.AvatarUrl,
            IsOnline = false,
            CommissionPercentage = dto.CommissionPercentage,
            BarberShopId = targetShopId.Value,
            InviteToken = inviteToken,
            InviteExpiresAtUtc = expiresAtUtc
        };

        await repository.CreateBarber(invitedBarber);

        return Result.Success(new BarberInviteResponseDto
        {
            BarberId = invitedBarber.Id,
            Name = invitedBarber.Name,
            Email = invitedBarber.Email,
            BarberShopId = targetShopId.Value,
            InviteToken = inviteToken,
            ExpiresAtUtc = expiresAtUtc
        });
    }

    public async Task<Result> UpdateAsync(int id, BarberDto dto)
    {
        if (id != dto.Id)
            return Result.Failure(Error.Validation("Barber.IdMismatch", "Route ID does not match payload ID."));

        var barberToUpdate = await repository.GetBarberById(id);
        if (barberToUpdate == null)
            return Result.Failure(Error.NotFound("Barber.NotFound", $"Barber with ID {id} was not found."));

        var canEdit = currentUserService.IsAdmin() ||
                      (currentUserService.IsInRole(UserRoles.BarberShopOwner) && currentUserService.GetBarberShopId() == barberToUpdate.BarberShopId) ||
                      (currentUserService.IsInRole(UserRoles.Barber) && currentUserService.GetBarberId() == barberToUpdate.Id);

        if (!canEdit)
            return Result.Failure(Error.Forbidden("Barber.Forbidden", "You are not authorized to update this barber."));

        barberToUpdate.Name = dto.Name;
        barberToUpdate.Email = dto.Email;
        barberToUpdate.PhoneNumber = dto.PhoneNumber;
        barberToUpdate.Nif = dto.Nif;
        barberToUpdate.Address = dto.Address;
        barberToUpdate.Bench = dto.Bench;
        barberToUpdate.AvatarUrl = dto.AvatarUrl;
        barberToUpdate.IsOnline = dto.IsOnline;

        if (dto.Specialties is { Count: > 0 })
            barberToUpdate.Specialties = dto.Specialties.ToList();
        else if (dto.Tags is { Count: > 0 })
            barberToUpdate.Specialties = dto.Tags.ToList();

        if (currentUserService.IsAdmin() || currentUserService.IsInRole(UserRoles.BarberShopOwner))
            barberToUpdate.CommissionPercentage = dto.CommissionPercentage;

        if (currentUserService.IsAdmin() && dto.BarberShopId.HasValue)
            barberToUpdate.BarberShopId = dto.BarberShopId;

        await repository.UpdateBarber(barberToUpdate);
        return Result.Success();
    }

    public async Task<Result<BarberDto>> SetOnlineStatusAsync(int id, bool isOnline)
    {
        var barber = await repository.GetBarberById(id);
        if (barber == null)
            return Result.Failure<BarberDto>(Error.NotFound("Barber.NotFound", $"Barber with ID {id} was not found."));

        var canEdit = currentUserService.IsAdmin() ||
                      (currentUserService.IsInRole(UserRoles.BarberShopOwner) && currentUserService.GetBarberShopId() == barber.BarberShopId) ||
                      (currentUserService.IsInRole(UserRoles.Barber) && currentUserService.GetBarberId() == barber.Id);

        if (!canEdit)
            return Result.Failure<BarberDto>(Error.Forbidden("Barber.Forbidden", "You are not authorized to change this barber's online status."));

        barber.IsOnline = isOnline;
        await repository.UpdateBarber(barber);
        return Result.Success(ToDto(barber));
    }

    public async Task<Result<BarberDto>> SetMyOnlineStatusAsync(bool isOnline)
    {
        var barber = await ResolveCurrentBarberAsync();
        if (barber == null)
            return Result.Failure<BarberDto>(Error.NotFound("Barber.NotFound", "Barber profile not found for current authenticated user."));

        barber.IsOnline = isOnline;
        await repository.UpdateBarber(barber);
        return Result.Success(ToDto(barber));
    }

    public async Task<Result> DeleteAsync(int id)
    {
        var barber = await repository.GetBarberById(id);
        if (barber == null)
            return Result.Failure(Error.NotFound("Barber.NotFound", $"Barber with ID {id} was not found."));

        var canDelete = currentUserService.IsAdmin() ||
                        (currentUserService.IsInRole(UserRoles.BarberShopOwner) && currentUserService.GetBarberShopId() == barber.BarberShopId);

        if (!canDelete)
            return Result.Failure(Error.Forbidden("Barber.Forbidden", "Only the BarberShopOwner or Admin can delete a barber."));

        await repository.DeleteBarber(id);
        return Result.Success();
    }

    private async Task<Barber?> ResolveCurrentBarberAsync()
    {
        var barberId = currentUserService.GetBarberId();
        if (barberId.HasValue)
            return await repository.GetBarberById(barberId.Value);

        var userId = currentUserService.GetUserId();
        if (!string.IsNullOrWhiteSpace(userId))
            return await repository.GetBarberByUserId(userId);

        return null;
    }

    private static BarberDto ToDto(Barber barber)
    {
        var reviews = barber.Reviews;
        var count = reviews?.Count ?? 0;
        var avg = count > 0 ? Math.Round(reviews!.Average(r => (double)r.Rating), 2) : 0;
        var completedCuts = barber.Appointments?.Count(a => a.Status == AppointmentStatus.Completed) ?? 0;
        var specialties = barber.Specialties?.ToList() ?? [];

        return new BarberDto
        {
            Id = barber.Id,
            Name = barber.Name,
            Email = barber.Email,
            PhoneNumber = barber.PhoneNumber,
            Nif = barber.Nif,
            Address = barber.Address,
            Bench = !string.IsNullOrWhiteSpace(barber.Bench) ? barber.Bench : $"Bancada #{barber.Id:D2}",
            Specialties = specialties,
            Tags = specialties,
            AvatarUrl = barber.AvatarUrl,
            IsOnline = barber.IsOnline,
            CommissionPercentage = barber.CommissionPercentage,
            CompletedCutsCount = completedCuts,
            BarberShopId = barber.BarberShopId,
            AverageRating = avg,
            TotalReviews = count,
            HasPendingInvite = string.IsNullOrWhiteSpace(barber.ApplicationUserId) && !string.IsNullOrWhiteSpace(barber.InviteToken)
        };
    }
}
