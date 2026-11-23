using System.Globalization;
using System.Security.Cryptography;
using Clipper.Api.Common;
using Clipper.Api.Constants;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.Appointment;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;

namespace Clipper.Api.Services;

public interface IAppointmentService
{
    Task<Result<AppointmentDto>> GetByIdAsync(int id);
    Task<Result<PagedResult<AppointmentDto>>> GetPagedAsync(
        int page,
        int pageSize,
        int? barberShopId = null,
        int? barberId = null,
        int? customerId = null,
        DateOnly? date = null,
        AppointmentStatus? status = null,
        DateOnly? fromDate = null,
        DateOnly? toDate = null);
    Task<Result<IEnumerable<AppointmentDto>>> GetMyAppointmentsAsync(string? filter = null, int? days = null);
    Task<Result<IEnumerable<AppointmentDto>>> GetMyBarberAppointmentsTodayAsync();
    Task<Result<IEnumerable<AppointmentDto>>> GetMyBarberAppointmentsAsync(DateOnly? fromDate = null, DateOnly? toDate = null);
    Task<Result<IEnumerable<AppointmentDto>>> GetByBarberAndDateAsync(int barberId, DateOnly date);
    Task<Result<IEnumerable<AppointmentDto>>> GetByCustomerAsync(int customerId);
    Task<Result<AppointmentDto>> CreateAsync(AppointmentCreateDto dto);
    Task<Result<AppointmentDto>> CreateGuestAsync(AppointmentGuestCreateDto dto);
    Task<Result<AppointmentDto>> CreateManualAsync(AppointmentCreateDto dto);
    Task<Result<AppointmentDto>> RescheduleAsync(int id, AppointmentRescheduleDto dto);
    Task<Result<AppointmentDto>> CheckInAsync(int id, string? bookingCode = null);
    Task<Result<AppointmentDto>> ConfirmAsync(int id);
    Task<Result<AppointmentDto>> CompleteAsync(int id);
    Task<Result<AppointmentDto>> CancelAsync(int id);
    Task<Result<PixChargeDto>> GetOrCreatePixChargeAsync(int id);
    Task<Result<AppointmentDto>> ConfirmPixPaymentAsync(int id);
}

public class AppointmentService(
    IAppointmentRepository repository,
    IBarberRepository barberRepository,
    ICustomerRepository customerRepository,
    IAvailabilityService availabilityService,
    ICurrentUserService currentUserService) : IAppointmentService
{
    private const decimal PixDiscountRate = 0.05m; // 5% Pix discount

    public async Task<Result<AppointmentDto>> GetByIdAsync(int id)
    {
        var appointment = await repository.GetAppointmentById(id);
        if (appointment == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Appointment.NotFound", $"Appointment with ID {id} was not found."));

        if (!CanViewAppointment(appointment))
            return Result.Failure<AppointmentDto>(Error.Forbidden("Appointment.Forbidden", "You do not have permission to view this appointment."));

        var dto = await MapSingleWithMetadataAsync(appointment);
        return Result.Success(dto);
    }

    public async Task<Result<PagedResult<AppointmentDto>>> GetPagedAsync(
        int page,
        int pageSize,
        int? barberShopId = null,
        int? barberId = null,
        int? customerId = null,
        DateOnly? date = null,
        AppointmentStatus? status = null,
        DateOnly? fromDate = null,
        DateOnly? toDate = null)
    {
        if (currentUserService.IsInRole(UserRoles.Customer))
        {
            customerId = currentUserService.GetCustomerId();
            if (!customerId.HasValue)
                return Result.Failure<PagedResult<AppointmentDto>>(Error.Forbidden("Appointment.Forbidden", "Customer profile not found for current user."));
        }
        else if (currentUserService.IsInRole(UserRoles.Barber) || currentUserService.IsInRole(UserRoles.BarberShopOwner))
        {
            barberShopId = currentUserService.GetBarberShopId();
        }

        var paged = await repository.GetPagedAppointments(page, pageSize, barberShopId, barberId, customerId, date, status, fromDate, toDate);
        var dtos = await MapManyWithMetadataAsync(paged.Items);
        return Result.Success(PagedResult<AppointmentDto>.Create(dtos, paged.Page, paged.PageSize, paged.TotalCount));
    }

    public async Task<Result<IEnumerable<AppointmentDto>>> GetMyAppointmentsAsync(string? filter = null, int? days = null)
    {
        var customerId = currentUserService.GetCustomerId();
        if (!customerId.HasValue)
        {
            var userId = currentUserService.GetUserId();
            if (!string.IsNullOrWhiteSpace(userId))
            {
                var customer = await customerRepository.GetCustomerByUserId(userId);
                customerId = customer?.Id;
            }
        }

        if (!customerId.HasValue)
            return Result.Failure<IEnumerable<AppointmentDto>>(Error.Forbidden("Appointment.Forbidden", "Customer profile not found for current user."));

        var appointments = (await repository.GetByCustomer(customerId.Value)).ToList();
        var nowUtc = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(filter))
        {
            var mode = filter.Trim().ToLowerInvariant();
            if (mode == "upcoming")
            {
                appointments = appointments
                    .Where(a => a.Status is AppointmentStatus.Pending or AppointmentStatus.Confirmed or AppointmentStatus.InChair &&
                                a.StartTime >= nowUtc.AddHours(-2))
                    .OrderBy(a => a.StartTime)
                    .ToList();
            }
            else if (mode == "history")
            {
                appointments = appointments
                    .Where(a => a.Status is AppointmentStatus.Completed or AppointmentStatus.Cancelled || a.StartTime < nowUtc)
                    .OrderByDescending(a => a.StartTime)
                    .ToList();
            }
        }

        if (days.HasValue && days.Value > 0)
        {
            var cutoff = nowUtc.AddDays(-days.Value);
            appointments = appointments.Where(a => a.StartTime >= cutoff).ToList();
        }

        var dtos = await MapManyWithMetadataAsync(appointments);
        return Result.Success<IEnumerable<AppointmentDto>>(dtos);
    }

    public async Task<Result<IEnumerable<AppointmentDto>>> GetMyBarberAppointmentsTodayAsync()
    {
        var barberId = await ResolveCurrentBarberIdAsync();
        if (!barberId.HasValue)
            return Result.Failure<IEnumerable<AppointmentDto>>(Error.Forbidden("Appointment.Forbidden", "Barber profile not found for current user."));

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var appointments = (await repository.GetByBarberAndDate(barberId.Value, today)).ToList();
        var dtos = await MapManyWithMetadataAsync(appointments);
        return Result.Success<IEnumerable<AppointmentDto>>(dtos);
    }

    public async Task<Result<IEnumerable<AppointmentDto>>> GetMyBarberAppointmentsAsync(DateOnly? fromDate = null, DateOnly? toDate = null)
    {
        if (fromDate.HasValue && toDate.HasValue && fromDate.Value > toDate.Value)
            return Result.Failure<IEnumerable<AppointmentDto>>(Error.Validation("Appointment.InvalidDateRange", "fromDate cannot be after toDate."));

        var barberId = await ResolveCurrentBarberIdAsync();
        if (!barberId.HasValue)
            return Result.Failure<IEnumerable<AppointmentDto>>(Error.Forbidden("Appointment.Forbidden", "Barber profile not found for current user."));

        var appointments = (await repository.GetByBarberAndDateRange(barberId.Value, fromDate, toDate)).ToList();
        if (appointments.Count == 0 && fromDate.HasValue && (!toDate.HasValue || toDate.Value == fromDate.Value))
        {
            appointments = (await repository.GetByBarberAndDate(barberId.Value, fromDate.Value)).ToList();
        }

        var dtos = await MapManyWithMetadataAsync(appointments);
        return Result.Success<IEnumerable<AppointmentDto>>(dtos);
    }

    public async Task<Result<IEnumerable<AppointmentDto>>> GetByBarberAndDateAsync(int barberId, DateOnly date)
    {
        var barber = await barberRepository.GetBarberById(barberId);
        if (barber == null)
            return Result.Failure<IEnumerable<AppointmentDto>>(Error.NotFound("Barber.NotFound", $"Barber with ID {barberId} was not found."));

        if (!currentUserService.IsAdmin() && currentUserService.GetBarberShopId() != barber.BarberShopId)
            return Result.Failure<IEnumerable<AppointmentDto>>(Error.Forbidden("Appointment.Forbidden", "You can only view appointments for barbers in your own BarberShop."));

        var appointments = (await repository.GetByBarberAndDate(barberId, date)).ToList();
        var dtos = await MapManyWithMetadataAsync(appointments);
        return Result.Success<IEnumerable<AppointmentDto>>(dtos);
    }

    public async Task<Result<IEnumerable<AppointmentDto>>> GetByCustomerAsync(int customerId)
    {
        if (currentUserService.IsInRole(UserRoles.Customer) && currentUserService.GetCustomerId() != customerId)
            return Result.Failure<IEnumerable<AppointmentDto>>(Error.Forbidden("Appointment.Forbidden", "Customers can only view their own appointments."));

        var appointments = (await repository.GetByCustomer(customerId)).ToList();
        var dtos = await MapManyWithMetadataAsync(appointments);
        return Result.Success<IEnumerable<AppointmentDto>>(dtos);
    }

    public async Task<Result<AppointmentDto>> CreateAsync(AppointmentCreateDto dto)
    {
        Customer? customer = null;

        if (currentUserService.IsInRole(UserRoles.Customer))
        {
            var claimCustomerId = currentUserService.GetCustomerId();
            if (!claimCustomerId.HasValue)
                return Result.Failure<AppointmentDto>(Error.Validation("Appointment.CustomerRequired", "A valid CustomerId is required."));

            customer = await customerRepository.GetCustomerById(claimCustomerId.Value);
            if (customer == null)
                return Result.Failure<AppointmentDto>(Error.NotFound("Customer.NotFound", $"Customer with ID {claimCustomerId.Value} was not found."));
        }
        else
        {
            var resolvedCustomerId = dto.CustomerId ?? currentUserService.GetCustomerId();
            if (resolvedCustomerId.HasValue)
            {
                customer = await customerRepository.GetCustomerById(resolvedCustomerId.Value);
                if (customer == null)
                    return Result.Failure<AppointmentDto>(Error.NotFound("Customer.NotFound", $"Customer with ID {resolvedCustomerId.Value} was not found."));
            }
            else if (!string.IsNullOrWhiteSpace(dto.CustomerEmail) || !string.IsNullOrWhiteSpace(dto.CustomerName))
            {
                customer = await ResolveOrCreateWalkInCustomerAsync(
                    dto.CustomerName ?? "Cliente Walk-in",
                    dto.CustomerEmail ?? $"walkin-{Guid.NewGuid():N}@clipper.local",
                    dto.CustomerPhone ?? "000000000");
            }
            else
            {
                return Result.Failure<AppointmentDto>(Error.Validation("Appointment.CustomerRequired", "A valid CustomerId or Guest customer details are required."));
            }
        }

        return await CreateInternalAsync(
            customer,
            dto.BarberId,
            dto.BarberShopId,
            dto.ServiceId,
            dto.ServiceIds,
            dto.AppointmentDate,
            dto.AppointmentTime,
            dto.Notes,
            dto.PaymentMethod,
            dto.HoldToken);
    }

    public async Task<Result<AppointmentDto>> CreateGuestAsync(AppointmentGuestCreateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.CustomerName) ||
            string.IsNullOrWhiteSpace(dto.CustomerEmail) ||
            string.IsNullOrWhiteSpace(dto.CustomerPhone))
        {
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.GuestDetailsRequired", "CustomerName, CustomerEmail, and CustomerPhone are required for guest checkout."));
        }

        var customer = await ResolveOrCreateWalkInCustomerAsync(dto.CustomerName, dto.CustomerEmail, dto.CustomerPhone);

        return await CreateInternalAsync(
            customer,
            dto.BarberId,
            dto.BarberShopId,
            dto.ServiceId,
            dto.ServiceIds,
            dto.AppointmentDate,
            dto.AppointmentTime,
            dto.Notes,
            dto.PaymentMethod,
            dto.HoldToken);
    }

    public async Task<Result<AppointmentDto>> CreateManualAsync(AppointmentCreateDto dto)
    {
        if (!currentUserService.IsAdmin() &&
            !currentUserService.IsInRole(UserRoles.BarberShopOwner) &&
            !currentUserService.IsInRole(UserRoles.Barber))
        {
            return Result.Failure<AppointmentDto>(Error.Forbidden("Appointment.Forbidden", "Only BarberShopOwner, Barber, or Admin can create manual walk-in appointments."));
        }

        if (!currentUserService.IsAdmin() && currentUserService.GetBarberShopId() != dto.BarberShopId)
        {
            return Result.Failure<AppointmentDto>(Error.Forbidden("Appointment.Forbidden", "You can only create manual appointments for your own BarberShop."));
        }

        Customer? customer;
        if (dto.CustomerId.HasValue)
        {
            customer = await customerRepository.GetCustomerById(dto.CustomerId.Value);
            if (customer == null)
                return Result.Failure<AppointmentDto>(Error.NotFound("Customer.NotFound", $"Customer with ID {dto.CustomerId.Value} was not found."));
        }
        else
        {
            var name = !string.IsNullOrWhiteSpace(dto.CustomerName) ? dto.CustomerName : "Cliente Walk-in";
            var email = !string.IsNullOrWhiteSpace(dto.CustomerEmail) ? dto.CustomerEmail : $"walkin-{Guid.NewGuid():N}@clipper.local";
            var phone = !string.IsNullOrWhiteSpace(dto.CustomerPhone) ? dto.CustomerPhone : "000000000";
            customer = await ResolveOrCreateWalkInCustomerAsync(name, email, phone);
        }

        return await CreateInternalAsync(
            customer,
            dto.BarberId,
            dto.BarberShopId,
            dto.ServiceId,
            dto.ServiceIds,
            dto.AppointmentDate,
            dto.AppointmentTime,
            dto.Notes,
            dto.PaymentMethod,
            dto.HoldToken,
            autoConfirm: true);
    }

    public async Task<Result<AppointmentDto>> RescheduleAsync(int id, AppointmentRescheduleDto dto)
    {
        var appointment = await repository.GetAppointmentById(id);
        if (appointment == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Appointment.NotFound", $"Appointment with ID {id} was not found."));

        if (!CanViewAppointment(appointment))
            return Result.Failure<AppointmentDto>(Error.Forbidden("Appointment.Forbidden", "You are not authorized to reschedule this appointment."));

        if (appointment.Status is AppointmentStatus.Completed or AppointmentStatus.Cancelled)
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.CannotReschedule", $"Cannot reschedule an appointment with status {appointment.Status}."));

        if (!DateTime.TryParseExact(
                $"{dto.AppointmentDate} {dto.AppointmentTime}",
                "yyyy-MM-dd HH:mm",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var parsedDateTime))
        {
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.InvalidDateTime", "Invalid date or time format. Expected 'yyyy-MM-dd' and 'HH:mm'."));
        }

        var targetBarberId = dto.BarberId ?? appointment.BarberId;
        var barber = await barberRepository.GetBarberById(targetBarberId);
        if (barber == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Barber.NotFound", $"Barber with ID {targetBarberId} was not found."));

        if (barber.BarberShopId != appointment.BarberShopId)
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.BarberShopMismatch", "The selected barber does not belong to this appointment's BarberShop."));

        var newStartUtc = DateTime.SpecifyKind(parsedDateTime, DateTimeKind.Utc);
        var newDate = DateOnly.FromDateTime(newStartUtc);
        var durationMinutes = appointment.TotalDurationMinutes > 0
            ? appointment.TotalDurationMinutes
            : (appointment.Service?.Duration ?? 30);

        if (newStartUtc != appointment.StartTime || targetBarberId != appointment.BarberId)
        {
            var availableSlots = await availabilityService.GetAvailableTimeSlots(
                targetBarberId,
                newDate,
                TimeSpan.FromMinutes(durationMinutes));

            if (!availableSlots.Contains(newStartUtc.TimeOfDay))
            {
                return Result.Failure<AppointmentDto>(Error.Conflict(
                    "Appointment.SlotUnavailable",
                    "The requested reschedule time slot is not available."));
            }
        }

        appointment.BarberId = targetBarberId;
        appointment.Barber = barber;
        appointment.StartTime = newStartUtc;

        await repository.UpdateAppointment(appointment);
        var mapped = await MapSingleWithMetadataAsync(appointment);
        return Result.Success(mapped);
    }

    public async Task<Result<AppointmentDto>> CheckInAsync(int id, string? bookingCode = null)
    {
        var appointment = await repository.GetAppointmentById(id);
        if (appointment == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Appointment.NotFound", $"Appointment with ID {id} was not found."));

        if (!CanManageShopAppointment(appointment))
            return Result.Failure<AppointmentDto>(Error.Forbidden("Appointment.Forbidden", "Only the assigned Barber, BarberShopOwner, or Admin can check in this appointment."));

        if (!string.IsNullOrWhiteSpace(bookingCode) && !string.IsNullOrWhiteSpace(appointment.BookingCode))
        {
            var expected = appointment.BookingCode.Trim().TrimStart('#');
            var provided = bookingCode.Trim().TrimStart('#');
            if (!string.Equals(expected, provided, StringComparison.OrdinalIgnoreCase))
            {
                return Result.Failure<AppointmentDto>(Error.Validation("Appointment.InvalidBookingCode", "The provided BookingCode does not match this appointment."));
            }
        }

        if (appointment.Status is AppointmentStatus.Cancelled or AppointmentStatus.Completed)
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.InvalidStatusTransition", $"Cannot check in an appointment with status {appointment.Status}."));

        appointment.Status = AppointmentStatus.InChair;
        appointment.CheckedInAtUtc = DateTime.UtcNow;

        await repository.UpdateAppointment(appointment);
        var mapped = await MapSingleWithMetadataAsync(appointment);
        return Result.Success(mapped);
    }

    public async Task<Result<AppointmentDto>> ConfirmAsync(int id)
    {
        var appointment = await repository.GetAppointmentById(id);
        if (appointment == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Appointment.NotFound", $"Appointment with ID {id} was not found."));

        if (!CanManageShopAppointment(appointment))
            return Result.Failure<AppointmentDto>(Error.Forbidden("Appointment.Forbidden", "Only the assigned Barber, BarberShopOwner, or Admin can confirm this appointment."));

        if (appointment.Status != AppointmentStatus.Pending)
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.InvalidStatusTransition", $"Only Pending appointments can be confirmed (current status: {appointment.Status})."));

        appointment.Status = AppointmentStatus.Confirmed;
        await repository.UpdateAppointment(appointment);
        var mapped = await MapSingleWithMetadataAsync(appointment);
        return Result.Success(mapped);
    }

    public async Task<Result<AppointmentDto>> CompleteAsync(int id)
    {
        var appointment = await repository.GetAppointmentById(id);
        if (appointment == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Appointment.NotFound", $"Appointment with ID {id} was not found."));

        if (!CanManageShopAppointment(appointment))
            return Result.Failure<AppointmentDto>(Error.Forbidden("Appointment.Forbidden", "Only the assigned Barber, BarberShopOwner, or Admin can complete this appointment."));

        if (appointment.Status is not (AppointmentStatus.Confirmed or AppointmentStatus.InChair))
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.InvalidStatusTransition", $"Only Confirmed or InChair appointments can be marked as Completed (current status: {appointment.Status})."));

        appointment.Status = AppointmentStatus.Completed;
        if (appointment.PaymentStatus == PaymentStatus.PayAtVenue)
            appointment.PaymentStatus = PaymentStatus.Paid;

        await repository.UpdateAppointment(appointment);
        var mapped = await MapSingleWithMetadataAsync(appointment);
        return Result.Success(mapped);
    }

    public async Task<Result<AppointmentDto>> CancelAsync(int id)
    {
        var appointment = await repository.GetAppointmentById(id);
        if (appointment == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Appointment.NotFound", $"Appointment with ID {id} was not found."));

        if (!CanViewAppointment(appointment))
            return Result.Failure<AppointmentDto>(Error.Forbidden("Appointment.Forbidden", "You are not authorized to cancel this appointment."));

        if (appointment.Status == AppointmentStatus.Completed)
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.CannotCancelCompleted", "Cannot cancel a completed appointment."));

        if (appointment.Status == AppointmentStatus.Cancelled)
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.AlreadyCancelled", "Appointment is already cancelled."));

        appointment.Status = AppointmentStatus.Cancelled;
        await repository.UpdateAppointment(appointment);
        var mapped = await MapSingleWithMetadataAsync(appointment);
        return Result.Success(mapped);
    }

    public async Task<Result<PixChargeDto>> GetOrCreatePixChargeAsync(int id)
    {
        var appointment = await repository.GetAppointmentById(id);
        if (appointment == null)
            return Result.Failure<PixChargeDto>(Error.NotFound("Appointment.NotFound", $"Appointment with ID {id} was not found."));

        if (string.IsNullOrWhiteSpace(appointment.PixQrCodePayload))
        {
            appointment.PaymentMethod = PaymentMethod.Pix;
            var basePrice = appointment.OriginalPrice > 0 ? appointment.OriginalPrice : (appointment.Service?.Price ?? 0m);
            appointment.OriginalPrice = basePrice;
            appointment.DiscountAmount = Math.Round(basePrice * PixDiscountRate, 2);
            appointment.FinalPrice = Math.Max(0, basePrice - appointment.DiscountAmount);
            if (appointment.PaymentStatus == PaymentStatus.PayAtVenue)
                appointment.PaymentStatus = PaymentStatus.Pending;

            appointment.PixQrCodePayload = GeneratePixCopyPastePayload(appointment.BookingCode, appointment.FinalPrice);
            await repository.UpdateAppointment(appointment);
        }

        return Result.Success(new PixChargeDto
        {
            AppointmentId = appointment.Id,
            BookingCode = appointment.BookingCode,
            OriginalPrice = appointment.OriginalPrice,
            DiscountAmount = appointment.DiscountAmount,
            FinalPrice = appointment.FinalPrice,
            PaymentStatus = appointment.PaymentStatus.ToString(),
            PixCopyPastePayload = appointment.PixQrCodePayload ?? string.Empty,
            ExpiresAtUtc = DateTime.UtcNow.AddMinutes(15)
        });
    }

    public async Task<Result<AppointmentDto>> ConfirmPixPaymentAsync(int id)
    {
        var appointment = await repository.GetAppointmentById(id);
        if (appointment == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Appointment.NotFound", $"Appointment with ID {id} was not found."));

        appointment.PaymentStatus = PaymentStatus.Paid;
        if (appointment.Status == AppointmentStatus.Pending)
            appointment.Status = AppointmentStatus.Confirmed;

        await repository.UpdateAppointment(appointment);
        var mapped = await MapSingleWithMetadataAsync(appointment);
        return Result.Success(mapped);
    }

    private async Task<Result<AppointmentDto>> CreateInternalAsync(
        Customer customer,
        int barberId,
        int barberShopId,
        int primaryServiceId,
        List<int>? serviceIds,
        string appointmentDate,
        string appointmentTime,
        string? notes,
        string? paymentMethodRaw,
        string? holdToken,
        bool autoConfirm = false)
    {
        var barber = await barberRepository.GetBarberById(barberId);
        if (barber == null)
            return Result.Failure<AppointmentDto>(Error.NotFound("Barber.NotFound", $"Barber with ID {barberId} was not found."));

        if (barber.BarberShopId != barberShopId)
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.BarberShopMismatch", "The selected barber does not belong to the specified BarberShop."));

        var requestedIds = new List<int>();
        if (serviceIds is { Count: > 0 })
            requestedIds.AddRange(serviceIds.Where(id => id > 0));
        if (primaryServiceId > 0 && !requestedIds.Contains(primaryServiceId))
            requestedIds.Insert(0, primaryServiceId);

        requestedIds = requestedIds.Distinct().ToList();
        if (requestedIds.Count == 0)
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.ServiceRequired", "At least one ServiceId is required."));

        var resolvedServices = new List<Service>();
        foreach (var svcId in requestedIds)
        {
            var svc = await repository.GetServiceById(svcId);
            if (svc == null || !svc.IsActive)
                return Result.Failure<AppointmentDto>(Error.NotFound("Service.NotFound", $"Active service with ID {svcId} was not found."));

            if (svc.BarberShopId != barberShopId)
                return Result.Failure<AppointmentDto>(Error.Validation("Appointment.ServiceShopMismatch", "The selected service does not belong to the specified BarberShop."));

            resolvedServices.Add(svc);
        }

        if (!DateTime.TryParseExact(
                $"{appointmentDate} {appointmentTime}",
                "yyyy-MM-dd HH:mm",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var parsedDateTime))
        {
            return Result.Failure<AppointmentDto>(Error.Validation("Appointment.InvalidDateTime", "Invalid date or time format. Expected 'yyyy-MM-dd' and 'HH:mm'."));
        }

        // Release slot hold if customer is checking out with their own hold token
        if (!string.IsNullOrWhiteSpace(holdToken))
        {
            await availabilityService.ReleaseSlotHoldAsync(holdToken);
        }

        var startTimeUtc = DateTime.SpecifyKind(parsedDateTime, DateTimeKind.Utc);
        var date = DateOnly.FromDateTime(startTimeUtc);
        var totalDurationMinutes = resolvedServices.Sum(s => s.Duration + s.BufferMinutes);
        var serviceDuration = TimeSpan.FromMinutes(totalDurationMinutes);

        var availableSlots = await availabilityService.GetAvailableTimeSlots(barberId, date, serviceDuration);
        if (!availableSlots.Contains(startTimeUtc.TimeOfDay))
        {
            return Result.Failure<AppointmentDto>(Error.Conflict(
                "Appointment.SlotUnavailable",
                "Sorry, this time slot is no longer available. Please choose another one."));
        }

        var paymentMethod = ParsePaymentMethod(paymentMethodRaw);
        var originalPrice = resolvedServices.Sum(s => s.Price);
        var discountAmount = paymentMethod == PaymentMethod.Pix
            ? Math.Round(originalPrice * PixDiscountRate, 2)
            : 0m;
        var finalPrice = Math.Max(0, originalPrice - discountAmount);

        var paymentStatus = paymentMethod switch
        {
            PaymentMethod.Pix => PaymentStatus.Pending,
            PaymentMethod.Card => PaymentStatus.Paid,
            _ => PaymentStatus.PayAtVenue
        };

        var bookingCode = GenerateBookingCode();
        var primaryService = resolvedServices[0];

        var newAppointment = new Appointment
        {
            CustomerId = customer.Id,
            Customer = customer,
            BarberId = barberId,
            Barber = barber,
            BarberShopId = barberShopId,
            ServiceId = primaryService.Id,
            Service = primaryService,
            TotalDurationMinutes = totalDurationMinutes,
            StartTime = startTimeUtc,
            Status = autoConfirm || paymentStatus == PaymentStatus.Paid
                ? AppointmentStatus.Confirmed
                : AppointmentStatus.Pending,
            Notes = notes,
            BookingCode = bookingCode,
            PaymentMethod = paymentMethod,
            PaymentStatus = paymentStatus,
            OriginalPrice = originalPrice,
            DiscountAmount = discountAmount,
            FinalPrice = finalPrice,
            PixQrCodePayload = paymentMethod == PaymentMethod.Pix
                ? GeneratePixCopyPastePayload(bookingCode, finalPrice)
                : null,
            AppointmentServices = resolvedServices.Select(s => new AppointmentServiceItem
            {
                ServiceId = s.Id,
                Service = s,
                DurationMinutes = s.Duration + s.BufferMinutes,
                Price = s.Price
            }).ToList()
        };

        var created = await repository.CreateAppointment(newAppointment);
        var reloaded = await repository.GetAppointmentById(created.Id) ?? created;
        var dto = await MapSingleWithMetadataAsync(reloaded);
        return Result.Success(dto);
    }

    private async Task<Customer> ResolveOrCreateWalkInCustomerAsync(string name, string email, string phone)
    {
        var existing = await customerRepository.GetCustomerByEmail(email.Trim());
        if (existing != null)
            return existing;

        var guestCustomer = new Customer
        {
            Name = name.Trim(),
            Email = email.Trim(),
            PhoneNumber = phone.Trim(),
            ApplicationUserId = null,
            IsGuest = true
        };

        await customerRepository.CreateCustomer(guestCustomer);
        return guestCustomer;
    }

    private async Task<int?> ResolveCurrentBarberIdAsync()
    {
        var claimBarberId = currentUserService.GetBarberId();
        if (claimBarberId.HasValue)
            return claimBarberId.Value;

        var userId = currentUserService.GetUserId();
        if (!string.IsNullOrWhiteSpace(userId))
        {
            var barber = await barberRepository.GetBarberByUserId(userId);
            return barber?.Id;
        }

        return null;
    }

    private async Task<AppointmentDto> MapSingleWithMetadataAsync(Appointment appointment)
    {
        var reviewedIds = await repository.GetReviewedAppointmentIdsAsync([appointment.Id]);
        var visitCounts = await repository.GetCustomerCompletedCountsAsync([appointment.CustomerId]);

        var hasReview = reviewedIds != null && reviewedIds.Contains(appointment.Id);
        var visits = visitCounts != null && visitCounts.TryGetValue(appointment.CustomerId, out var count) ? count : 0;

        return appointment.ToDto(hasReview, visits);
    }

    private async Task<List<AppointmentDto>> MapManyWithMetadataAsync(IReadOnlyCollection<Appointment> appointments)
    {
        if (appointments.Count == 0)
            return [];

        var appointmentIds = appointments.Select(a => a.Id).ToList();
        var customerIds = appointments.Select(a => a.CustomerId).Distinct().ToList();

        var reviewedIds = await repository.GetReviewedAppointmentIdsAsync(appointmentIds);
        var visitCounts = await repository.GetCustomerCompletedCountsAsync(customerIds);

        return appointments.Select(a =>
        {
            var hasReview = reviewedIds != null && reviewedIds.Contains(a.Id);
            var visits = visitCounts != null && visitCounts.TryGetValue(a.CustomerId, out var count) ? count : 0;
            return a.ToDto(hasReview, visits);
        }).ToList();
    }

    private static PaymentMethod ParsePaymentMethod(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return PaymentMethod.Bench;

        if (Enum.TryParse<PaymentMethod>(raw, true, out var parsed))
            return parsed;

        return raw.Trim().ToLowerInvariant() switch
        {
            "pix" => PaymentMethod.Pix,
            "card" or "credit_card" or "cartao" => PaymentMethod.Card,
            "cash" or "dinheiro" => PaymentMethod.Cash,
            "mbway" => PaymentMethod.MbWay,
            _ => PaymentMethod.Bench
        };
    }

    private static string GenerateBookingCode()
    {
        var num = RandomNumberGenerator.GetInt32(1000, 9999);
        return $"#CLP-{num}";
    }

    private static string GeneratePixCopyPastePayload(string bookingCode, decimal amount)
    {
        var cleanCode = bookingCode.Replace("#", "");
        var amountStr = amount.ToString("0.00", CultureInfo.InvariantCulture);
        return $"00020126360014BR.GOV.BCB.PIX0114clipper@pix.br520400005303986540{amountStr.Length}{amountStr}5802BR5907CLIPPER6008SAOPAULO62120508{cleanCode}6304ABCD";
    }

    private bool CanViewAppointment(Appointment appointment) =>
        currentUserService.IsAdmin() ||
        (currentUserService.IsInRole(UserRoles.Customer) && currentUserService.GetCustomerId() == appointment.CustomerId) ||
        CanManageShopAppointment(appointment);

    private bool CanManageShopAppointment(Appointment appointment) =>
        currentUserService.IsAdmin() ||
        (currentUserService.IsInRole(UserRoles.BarberShopOwner) && currentUserService.GetBarberShopId() == appointment.BarberShopId) ||
        (currentUserService.IsInRole(UserRoles.Barber) && currentUserService.GetBarberId() == appointment.BarberId);
}
