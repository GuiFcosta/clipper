using Clipper.Api.Common;
using Clipper.Api.Constants;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.Appointment;
using Clipper.Api.Models.Dto.Availability;
using Clipper.Api.Models.Dto.Barber;
using Clipper.Api.Models.Dto.BarberShopDto;
using Clipper.Api.Models.Dto.ExternalIntegration;
using Clipper.Api.Models.Dto.TimeBlock;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;
using Clipper.Api.Services;
using FluentAssertions;
using Microsoft.AspNetCore.Identity;
using Moq;

namespace Clipper.Tests;

public class GapAnalysisFeaturesTests
{
    private readonly Mock<IAppointmentRepository> _appointmentRepoMock = new();
    private readonly Mock<IBarberRepository> _barberRepoMock = new();
    private readonly Mock<IBarberShopRepository> _barberShopRepoMock = new();
    private readonly Mock<ICustomerRepository> _customerRepoMock = new();
    private readonly Mock<IAvailabilityServiceRepository> _availabilityRepoMock = new();
    private readonly Mock<IServiceRepository> _serviceRepoMock = new();
    private readonly Mock<ITimeBlockRepository> _timeBlockRepoMock = new();
    private readonly Mock<IExternalIntegrationRepository> _integrationRepoMock = new();
    private readonly Mock<ICurrentUserService> _currentUserMock = new();

    private AvailabilityService CreateAvailabilityService() =>
        new(_availabilityRepoMock.Object, _serviceRepoMock.Object, _barberRepoMock.Object);

    private AppointmentService CreateAppointmentService(IAvailabilityService? availabilityService = null) =>
        new(
            _appointmentRepoMock.Object,
            _barberRepoMock.Object,
            _customerRepoMock.Object,
            availabilityService ?? CreateAvailabilityService(),
            _currentUserMock.Object);

    private CustomerService CreateCustomerService(IAvailabilityService? availabilityService = null) =>
        new(
            _customerRepoMock.Object,
            _currentUserMock.Object,
            _appointmentRepoMock.Object,
            availabilityService ?? CreateAvailabilityService());

    private TimeBlockService CreateTimeBlockService() =>
        new(_timeBlockRepoMock.Object, _barberRepoMock.Object, _currentUserMock.Object);

    private BarberShopService CreateBarberShopService(IAvailabilityService? availabilityService = null) =>
        new(_barberShopRepoMock.Object, _currentUserMock.Object, availabilityService ?? CreateAvailabilityService());

    private ExternalIntegrationService CreateExternalIntegrationService() =>
        new(
            _integrationRepoMock.Object,
            _barberShopRepoMock.Object,
            _barberRepoMock.Object,
            _timeBlockRepoMock.Object,
            _currentUserMock.Object);

    [Fact]
    public async Task Availability_MultiServiceAndSlotHold_ShouldCombineDurationsAndHoldSlot()
    {
        // Arrange
        var date = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1));
        _barberRepoMock.Setup(r => r.GetBarberById(1))
            .ReturnsAsync(new Barber { Id = 1, Name = "Lucas", BarberShopId = 10 });

        _serviceRepoMock.Setup(r => r.GetServiceById(101))
            .ReturnsAsync(new Service { Id = 101, Name = "Corte", Duration = 30, BufferMinutes = 5, Price = 80m, IsActive = true, BarberShopId = 10 });
        _serviceRepoMock.Setup(r => r.GetServiceById(102))
            .ReturnsAsync(new Service { Id = 102, Name = "Barba", Duration = 25, BufferMinutes = 0, Price = 50m, IsActive = true, BarberShopId = 10 });

        _availabilityRepoMock.Setup(r => r.GetBarberScheduleAsync(1, date.DayOfWeek))
            .ReturnsAsync(new BarberSchedule
            {
                BarberId = 1,
                DayOfWeek = date.DayOfWeek,
                StartTime = new TimeSpan(9, 0, 0),
                EndTime = new TimeSpan(11, 0, 0),
                LunchBreakStartTime = TimeSpan.Zero,
                LunchBreakEndTime = TimeSpan.Zero
            });

        _availabilityRepoMock.Setup(r => r.GetBarberAppointmentsAsync(1, date))
            .ReturnsAsync([]);
        _availabilityRepoMock.Setup(r => r.GetBarberTimeBlocksAsync(1, date))
            .ReturnsAsync([]);

        var activeHolds = new List<SlotHold>();
        _availabilityRepoMock.Setup(r => r.GetActiveSlotHoldsAsync(1, date, It.IsAny<DateTime>()))
            .ReturnsAsync(() => activeHolds);
        _availabilityRepoMock.Setup(r => r.CreateSlotHoldAsync(It.IsAny<SlotHold>()))
            .ReturnsAsync((SlotHold h) =>
            {
                activeHolds.Add(h);
                return h;
            });

        var sut = CreateAvailabilityService();

        // Act 1: Multi-service availability (30+5 + 25 = 60 min total window in 09:00..11:00)
        var slotsRes = await sut.GetAvailableSlotsAsync(1, date, null, [101, 102], null);
        slotsRes.IsSuccess.Should().BeTrue();
        var slots = slotsRes.Value.ToList();
        slots.Should().Contain(new TimeSpan(9, 0, 0));
        slots.Should().Contain(new TimeSpan(10, 0, 0));
        slots.Should().NotContain(new TimeSpan(10, 15, 0)); // 10:15 + 60m = 11:15 > 11:00

        // Act 2: Hold 09:00 slot
        var holdRes = await sut.HoldSlotAsync(new SlotHoldRequestDto
        {
            BarberId = 1,
            Date = date,
            StartTime = "09:00",
            ServiceIds = [101, 102]
        });

        holdRes.IsSuccess.Should().BeTrue();
        holdRes.Value.HoldToken.Should().NotBeNullOrWhiteSpace();
        holdRes.Value.DurationMinutes.Should().Be(60);

        // Act 3: 09:00 should now be blocked by the active hold
        var slotsAfterHold = (await sut.GetAvailableSlotsAsync(1, date, null, [101, 102], null)).Value.ToList();
        slotsAfterHold.Should().NotContain(new TimeSpan(9, 0, 0));
        slotsAfterHold.Should().Contain(new TimeSpan(10, 0, 0));
    }

    [Fact]
    public async Task GuestCheckout_MultiServiceWithPix_ShouldCalculateDiscountAndGenerateBookingCode()
    {
        // Arrange
        var tomorrow = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1));
        var availabilityMock = new Mock<IAvailabilityService>();
        availabilityMock.Setup(s => s.GetAvailableTimeSlots(5, tomorrow, TimeSpan.FromMinutes(50)))
            .ReturnsAsync([new TimeSpan(14, 0, 0)]);

        _customerRepoMock.Setup(r => r.GetCustomerByEmail("guest@clipper.com"))
            .ReturnsAsync((Customer?)null);
        _customerRepoMock.Setup(r => r.CreateCustomer(It.IsAny<Customer>()))
            .Callback<Customer>(c => c.Id = 77)
            .Returns(Task.CompletedTask);

        _barberRepoMock.Setup(r => r.GetBarberById(5))
            .ReturnsAsync(new Barber { Id = 5, Name = "Rafael", Bench = "Bancada #02", BarberShopId = 10 });

        _appointmentRepoMock.Setup(r => r.GetServiceById(1))
            .ReturnsAsync(new Service { Id = 1, Name = "Corte", Duration = 30, Price = 100m, IsActive = true, BarberShopId = 10 });
        _appointmentRepoMock.Setup(r => r.GetServiceById(2))
            .ReturnsAsync(new Service { Id = 2, Name = "Barba", Duration = 20, Price = 60m, IsActive = true, BarberShopId = 10 });

        _appointmentRepoMock.Setup(r => r.CreateAppointment(It.IsAny<Appointment>()))
            .ReturnsAsync((Appointment a) =>
            {
                a.Id = 500;
                return a;
            });

        var sut = CreateAppointmentService(availabilityMock.Object);

        // Act
        var result = await sut.CreateGuestAsync(new AppointmentGuestCreateDto
        {
            CustomerName = "Visitante VIP",
            CustomerEmail = "guest@clipper.com",
            CustomerPhone = "11988887777",
            BarberId = 5,
            BarberShopId = 10,
            ServiceIds = [1, 2],
            AppointmentDate = tomorrow.ToString("yyyy-MM-dd"),
            AppointmentTime = "14:00",
            PaymentMethod = "pix"
        });

        // Assert
        result.IsSuccess.Should().BeTrue();
        result.Value.CustomerId.Should().Be(77);
        result.Value.ServiceDuration.Should().Be(50);
        result.Value.OriginalPrice.Should().Be(160m);
        result.Value.DiscountAmount.Should().Be(8m); // 5% Pix discount on 160
        result.Value.FinalPrice.Should().Be(152m);
        result.Value.PaymentMethod.Should().Be("pix");
        result.Value.PaymentStatus.Should().Be("Pending");
        result.Value.BookingCode.Should().StartWith("#CLP-");
        result.Value.PixQrCodePayload.Should().NotBeNullOrWhiteSpace();
        result.Value.Services.Should().HaveCount(2);
    }

    [Fact]
    public async Task Appointment_CheckInAndReschedule_ShouldValidateQrCodeAndTransitionToInChair()
    {
        // Arrange
        var tomorrow = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1));
        var appointment = new Appointment
        {
            Id = 25,
            CustomerId = 10,
            BarberId = 5,
            BarberShopId = 2,
            ServiceId = 3,
            TotalDurationMinutes = 30,
            BookingCode = "#CLP-8942",
            StartTime = tomorrow.ToDateTime(new TimeOnly(10, 0), DateTimeKind.Utc),
            Status = AppointmentStatus.Confirmed,
            Service = new Service { Id = 3, Name = "Corte", Duration = 30, Price = 80m }
        };

        var availabilityMock = new Mock<IAvailabilityService>();
        availabilityMock.Setup(s => s.GetAvailableTimeSlots(5, tomorrow, TimeSpan.FromMinutes(30)))
            .ReturnsAsync([new TimeSpan(15, 30, 0)]);

        _appointmentRepoMock.Setup(r => r.GetAppointmentById(25)).ReturnsAsync(appointment);
        _barberRepoMock.Setup(r => r.GetBarberById(5)).ReturnsAsync(new Barber { Id = 5, Name = "João", BarberShopId = 2 });
        _currentUserMock.Setup(u => u.IsInRole(UserRoles.BarberShopOwner)).Returns(true);
        _currentUserMock.Setup(u => u.GetBarberShopId()).Returns(2);

        var sut = CreateAppointmentService(availabilityMock.Object);

        // Act 1: Reschedule to 15:30
        var rescheduleRes = await sut.RescheduleAsync(25, new AppointmentRescheduleDto
        {
            AppointmentDate = tomorrow.ToString("yyyy-MM-dd"),
            AppointmentTime = "15:30"
        });
        rescheduleRes.IsSuccess.Should().BeTrue();
        rescheduleRes.Value.StartTime.Should().EndWith("15:30");

        // Act 2: Check-in with wrong QR Code should fail
        var badCheckIn = await sut.CheckInAsync(25, "#CLP-0000");
        badCheckIn.IsFailure.Should().BeTrue();
        badCheckIn.Error.Code.Should().Be("Appointment.InvalidBookingCode");

        // Act 3: Check-in with matching QR Code transitions to InChair
        var goodCheckIn = await sut.CheckInAsync(25, "#CLP-8942");
        goodCheckIn.IsSuccess.Should().BeTrue();
        goodCheckIn.Value.Status.Should().Be(AppointmentStatus.InChair);
        goodCheckIn.Value.CheckedInAtUtc.Should().NotBeNull();

        // Act 4: Complete from InChair transitions to Completed
        var completeRes = await sut.CompleteAsync(25);
        completeRes.IsSuccess.Should().BeTrue();
        completeRes.Value.Status.Should().Be(AppointmentStatus.Completed);
    }

    [Fact]
    public async Task CustomerStatsAndQuickRebook_ShouldComputeFrequencyAndNextSlots()
    {
        // Arrange
        _currentUserMock.Setup(u => u.GetCustomerId()).Returns(12);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var past1 = new Appointment
        {
            Id = 1,
            CustomerId = 12,
            BarberId = 4,
            BarberShopId = 10,
            ServiceId = 7,
            StartTime = DateTime.UtcNow.AddDays(-30),
            Status = AppointmentStatus.Completed,
            FinalPrice = 90m,
            BarberShop = new BarberShop { Id = 10, Name = "Studio V", Neighborhood = "Pinheiros" },
            Barber = new Barber { Id = 4, Name = "Marco", Bench = "Bancada #01" },
            Service = new Service { Id = 7, Name = "Corte Editorial", Duration = 45, Price = 90m }
        };
        var past2 = new Appointment
        {
            Id = 2,
            CustomerId = 12,
            BarberId = 4,
            BarberShopId = 10,
            ServiceId = 7,
            StartTime = DateTime.UtcNow.AddDays(-10),
            Status = AppointmentStatus.Completed,
            FinalPrice = 90m,
            BarberShop = past1.BarberShop,
            Barber = past1.Barber,
            Service = past1.Service
        };

        _appointmentRepoMock.Setup(r => r.GetByCustomer(12))
            .ReturnsAsync([past2, past1]);

        var availabilityMock = new Mock<IAvailabilityService>();
        availabilityMock.Setup(s => s.GetAvailableTimeSlots(4, today, TimeSpan.FromMinutes(45)))
            .ReturnsAsync([new TimeSpan(23, 45, 0)]);

        var sut = CreateCustomerService(availabilityMock.Object);

        // Act
        var statsRes = await sut.GetMyStatsAsync();
        var rebookRes = await sut.GetMyQuickRebookAsync();

        // Assert
        statsRes.IsSuccess.Should().BeTrue();
        statsRes.Value.CompletedAppointmentsCount.Should().Be(2);
        statsRes.Value.AverageFrequencyDays.Should().Be(20);
        statsRes.Value.EstimatedTimeSavedMinutes.Should().Be(50);
        statsRes.Value.TotalSpent.Should().Be(180m);

        rebookRes.IsSuccess.Should().BeTrue();
        var items = rebookRes.Value.ToList();
        items.Should().ContainSingle();
        items[0].BarberShopName.Should().Be("Studio V");
        items[0].NextAvailableSlots.Should().Contain("23:45");
    }

    [Fact]
    public async Task TimeBlock_WholeShopAndRecurring_ShouldAllowOwnerToBlockEntireUnit()
    {
        // Arrange
        _currentUserMock.Setup(u => u.IsInRole(UserRoles.BarberShopOwner)).Returns(true);
        _currentUserMock.Setup(u => u.GetBarberShopId()).Returns(10);

        _timeBlockRepoMock.Setup(r => r.CreateAsync(It.IsAny<TimeBlock>()))
            .ReturnsAsync((TimeBlock tb) =>
            {
                tb.Id = 99;
                return tb;
            });

        var sut = CreateTimeBlockService();

        // Act
        var result = await sut.CreateAsync(new TimeBlockCreateDto
        {
            BarberId = null, // Whole shop
            BarberShopId = 10,
            StartDateTime = DateTime.UtcNow.AddDays(1),
            EndDateTime = DateTime.UtcNow.AddDays(1).AddHours(3),
            Reason = "Manutenção da Unidade",
            IsRecurring = true,
            RecurringDays = [DayOfWeek.Monday]
        });

        // Assert
        result.IsSuccess.Should().BeTrue();
        result.Value.IsWholeShop.Should().BeTrue();
        result.Value.BarberShopId.Should().Be(10);
        result.Value.IsRecurring.Should().BeTrue();
        result.Value.RecurringDays.Should().Contain(DayOfWeek.Monday);
    }

    [Fact]
    public async Task ExternalIntegration_CreateAndSyncAvailability_ShouldGenerateApiKeyAndImportBusyBlocks()
    {
        // Arrange
        _currentUserMock.Setup(u => u.IsInRole(UserRoles.BarberShopOwner)).Returns(true);
        _currentUserMock.Setup(u => u.GetBarberShopId()).Returns(10);
        _barberShopRepoMock.Setup(r => r.ExistsAsync(10)).ReturnsAsync(true);
        _barberRepoMock.Setup(r => r.GetBarberById(3)).ReturnsAsync(new Barber { Id = 3, Name = "Caio", BarberShopId = 10 });

        ExternalIntegration? savedIntegration = null;
        _integrationRepoMock.Setup(r => r.CreateAsync(It.IsAny<ExternalIntegration>()))
            .ReturnsAsync((ExternalIntegration ei) =>
            {
                ei.Id = 1;
                savedIntegration = ei;
                return ei;
            });
        _integrationRepoMock.Setup(r => r.GetByIdAsync(1))
            .ReturnsAsync(() => savedIntegration);

        _timeBlockRepoMock.Setup(r => r.CreateAsync(It.IsAny<TimeBlock>()))
            .ReturnsAsync((TimeBlock tb) => tb);

        var sut = CreateExternalIntegrationService();

        // Act 1: Create Integration
        var createRes = await sut.CreateAsync(new ExternalIntegrationCreateDto
        {
            Name = "Google Calendar Sync",
            Provider = "GoogleCalendar",
            WebhookUrl = "https://hooks.example.com/clipper",
            SyncExternalAvailability = true
        });

        createRes.IsSuccess.Should().BeTrue();
        createRes.Value.PlainTextApiKey.Should().StartWith("clp_live_");
        createRes.Value.ApiKeyPrefix.Should().HaveLength(16);

        // Act 2: Sync External Busy Slots
        var syncRes = await sut.SyncExternalAvailabilityAsync(1, new ExternalAvailabilitySyncDto
        {
            BarberId = 3,
            BusySlots =
            [
                new ExternalBusySlotDto
                {
                    StartDateTimeUtc = DateTime.UtcNow.AddDays(2),
                    EndDateTimeUtc = DateTime.UtcNow.AddDays(2).AddHours(1),
                    Reason = "Evento Google Calendar"
                }
            ]
        });

        syncRes.IsSuccess.Should().BeTrue();
        syncRes.Value.Should().Be(1);
    }

    [Fact]
    public async Task RadarEndpoint_WithFilters_ShouldReturnEnrichedShopsAndTotalSlots()
    {
        // Arrange
        var availabilityMock = new Mock<IAvailabilityService>();
        availabilityMock.Setup(s => s.GetAvailableTimeSlots(It.IsAny<int>(), It.IsAny<DateOnly>(), It.IsAny<TimeSpan>()))
            .ReturnsAsync([new TimeSpan(18, 0, 0), new TimeSpan(19, 0, 0)]);

        var shop = new BarberShop
        {
            Id = 1,
            Name = "Corleone Speakeasy",
            Address = "Rua Oscar Freire, 500 - Jardins",
            Neighborhood = "Jardins",
            City = "São Paulo",
            StyleCategory = StyleCategory.Classic,
            StyleTag = "Clássica & Speakeasy",
            ClosingTime = new TimeSpan(22, 0, 0),
            AcceptsPix = true,
            Latitude = "-23.561684",
            Longitude = "-46.671378",
            Services = [new Service { Id = 1, Name = "Corte Tesoura", Duration = 45, Price = 110m, IsActive = true, BarberShopId = 1 }],
            Barbers = [new Barber { Id = 1, Name = "Matheus", IsOnline = true, BarberShopId = 1 }],
            Reviews = [new Review { Id = 1, Rating = 5 }]
        };

        _barberShopRepoMock.Setup(r => r.GetAllBarberShopsWithDetailsAsync())
            .ReturnsAsync([shop]);

        var sut = CreateBarberShopService(availabilityMock.Object);

        // Act
        var result = await sut.GetRadarAsync(new BarberShopRadarFilterDto
        {
            Category = "classica",
            OpenLate = true,
            AcceptsPix = true,
            MinRating = 4.95,
            Lat = -23.562000,
            Lng = -46.672000,
            RadiusKm = 5
        });

        // Assert
        result.IsSuccess.Should().BeTrue();
        result.Value.TotalCount.Should().Be(1);
        result.Value.TotalAvailableSlotsToday.Should().Be(2);
        var item = result.Value.Items.Single();
        item.StartingPrice.Should().Be(110m);
        item.DistanceKm.Should().NotBeNull();
        item.NextSlots.Should().Contain("18:00");
    }
}
