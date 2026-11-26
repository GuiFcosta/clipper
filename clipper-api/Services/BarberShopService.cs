using System.Globalization;
using Clipper.Api.Common;
using Clipper.Api.Interfaces;
using Clipper.Api.Models.Dto.BarberShopDto;
using Clipper.Api.Models.Entities;
using Clipper.Api.Models.Enums;

namespace Clipper.Api.Services;

public interface IBarberShopService
{
    Task<Result<PagedResult<BarberShopDto>>> GetPagedAsync(int page, int pageSize, string? search = null);
    Task<Result<BarberShopRadarResponseDto>> GetRadarAsync(BarberShopRadarFilterDto filter);
    Task<Result<BarberShopDto>> GetByIdAsync(int id);
    Task<Result<BarberShopDashboardDto>> GetDashboardAsync(int id, DateOnly? fromDate = null, DateOnly? toDate = null);
    Task<Result<BarberShopDto>> CreateAsync(BsCreateDto dto);
    Task<Result> UpdateAsync(int id, BarberShopDto dto);
    Task<Result> DeleteAsync(int id);
}

public class BarberShopService(
    IBarberShopRepository repository,
    ICurrentUserService currentUserService,
    IAvailabilityService? availabilityService = null) : IBarberShopService
{
    public async Task<Result<PagedResult<BarberShopDto>>> GetPagedAsync(int page, int pageSize, string? search = null)
    {
        var paged = await repository.GetPagedBarberShops(page, pageSize, search);
        var dtoItems = paged.Items.Select(ToDto).ToList();
        return Result.Success(PagedResult<BarberShopDto>.Create(dtoItems, paged.Page, paged.PageSize, paged.TotalCount));
    }

    public async Task<Result<BarberShopRadarResponseDto>> GetRadarAsync(BarberShopRadarFilterDto filter)
    {
        var page = filter.Page <= 0 ? 1 : filter.Page;
        var pageSize = filter.PageSize <= 0 ? 12 : Math.Min(filter.PageSize, 100);

        var allShops = (await repository.GetAllBarberShopsWithDetailsAsync()).ToList();
        if (allShops.Count == 0)
            allShops = (await repository.GetAllBarberShops()).ToList();

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var nowTimeOfDay = DateTime.UtcNow.TimeOfDay;
        var radarItems = new List<BarberShopRadarItemDto>();

        foreach (var shop in allShops)
        {
            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var term = filter.Search.Trim().ToLowerInvariant();
                if (!shop.Name.ToLowerInvariant().Contains(term) &&
                    !shop.Address.ToLowerInvariant().Contains(term) &&
                    !shop.Neighborhood.ToLowerInvariant().Contains(term) &&
                    !shop.City.ToLowerInvariant().Contains(term))
                {
                    continue;
                }
            }

            if (!string.IsNullOrWhiteSpace(filter.Category) &&
                !string.Equals(filter.Category, "todos", StringComparison.OrdinalIgnoreCase))
            {
                var catTerm = filter.Category.Trim().ToLowerInvariant();
                var shopCat = ResolveFrontendCategoryKey(shop.StyleCategory, shop.StyleTag);
                if (!shopCat.Contains(catTerm) &&
                    !shop.StyleCategory.ToString().ToLowerInvariant().Contains(catTerm) &&
                    !(shop.StyleTag ?? string.Empty).ToLowerInvariant().Contains(catTerm))
                {
                    continue;
                }
            }

            if (filter.AcceptsPix == true && !shop.AcceptsPix)
                continue;

            if (filter.OpenLate == true && shop.ClosingTime < new TimeSpan(21, 0, 0))
                continue;

            var activeServices = (shop.Services ?? [])
                .Where(s => s.IsActive)
                .OrderBy(s => s.Price)
                .ToList();

            if (!string.IsNullOrWhiteSpace(filter.Service))
            {
                var svcTerm = filter.Service.Trim().ToLowerInvariant();
                var matchesService = activeServices.Any(s =>
                    s.Name.ToLowerInvariant().Contains(svcTerm) ||
                    s.Description.ToLowerInvariant().Contains(svcTerm));

                if (!matchesService)
                    continue;
            }

            var reviews = shop.Reviews ?? [];
            var totalReviews = reviews.Count;
            var avgRating = totalReviews > 0 ? Math.Round(reviews.Average(r => (double)r.Rating), 2) : 0;

            if (filter.MinRating.HasValue && avgRating < filter.MinRating.Value)
                continue;

            double? distanceKm = null;
            if (filter.Lat.HasValue && filter.Lng.HasValue &&
                TryParseCoordinate(shop.Latitude, out var shopLat) &&
                TryParseCoordinate(shop.Longitude, out var shopLng))
            {
                distanceKm = Math.Round(CalculateHaversineKm(filter.Lat.Value, filter.Lng.Value, shopLat, shopLng), 2);
                if (filter.RadiusKm.HasValue && distanceKm > filter.RadiusKm.Value)
                    continue;
            }

            var primaryService = !string.IsNullOrWhiteSpace(filter.Service)
                ? activeServices.FirstOrDefault(s =>
                      s.Name.Contains(filter.Service.Trim(), StringComparison.OrdinalIgnoreCase) ||
                      s.Description.Contains(filter.Service.Trim(), StringComparison.OrdinalIgnoreCase))
                  ?? activeServices.FirstOrDefault()
                : activeServices.FirstOrDefault();

            var barbers = (shop.Barbers ?? []).ToList();
            var onlineBarbers = barbers.Where(b => b.IsOnline).ToList();
            var primaryBarber = onlineBarbers.FirstOrDefault() ?? barbers.FirstOrDefault();

            var duration = TimeSpan.FromMinutes(
                primaryService != null
                    ? primaryService.Duration + primaryService.BufferMinutes
                    : 30);

            var allShopSlotsToday = new SortedSet<TimeSpan>();
            var availableBenchesNow = 0;

            if (availabilityService != null && barbers.Count > 0)
            {
                foreach (var barber in barbers.Where(b => b.IsOnline))
                {
                    var slots = (await availabilityService.GetAvailableTimeSlots(barber.Id, today, duration)).ToList();
                    foreach (var s in slots)
                        allShopSlotsToday.Add(s);

                    if (slots.Any(s => s >= nowTimeOfDay && s <= nowTimeOfDay.Add(TimeSpan.FromMinutes(60))))
                        availableBenchesNow++;
                }
            }
            else if (barbers.Count > 0)
            {
                availableBenchesNow = onlineBarbers.Count;
            }

            var upcomingSlots = allShopSlotsToday
                .Where(s => s >= nowTimeOfDay || allShopSlotsToday.All(x => x < nowTimeOfDay))
                .Select(s => s.ToString(@"hh\:mm"))
                .ToList();

            if (filter.LiveOnly == true)
            {
                var hasSlotWithin60Min = allShopSlotsToday.Any(s =>
                    s >= nowTimeOfDay && s <= nowTimeOfDay.Add(TimeSpan.FromMinutes(60)));
                if (!hasSlotWithin60Min)
                    continue;
            }

            var startingPrice = activeServices.Count > 0 ? activeServices.Min(s => s.Price) : 0m;
            var closingFormatted = FormatTimeSpan(shop.ClosingTime, "20:00");

                var (resolvedLat, resolvedLng, resolvedNb, resolvedCt) =
                    await PortugalGeocoder.ResolveCoordinatesAsync(
                        shop.Address,
                        shop.Latitude,
                        shop.Longitude,
                        shop.Neighborhood,
                        shop.City);

                radarItems.Add(new BarberShopRadarItemDto
                {
                    Id = shop.Id,
                    Name = shop.Name,
                    Address = shop.Address,
                    Neighborhood = !string.IsNullOrWhiteSpace(resolvedNb) ? resolvedNb : ExtractNeighborhood(shop.Address),
                    City = !string.IsNullOrWhiteSpace(resolvedCt) ? resolvedCt : "Lisboa",
                    StyleCategory = ResolveFrontendCategoryKey(shop.StyleCategory, shop.StyleTag),
                    StyleTag = !string.IsNullOrWhiteSpace(shop.StyleTag) ? shop.StyleTag : ResolveDefaultStyleTag(shop.StyleCategory),
                    Bio = !string.IsNullOrWhiteSpace(shop.Description)
                        ? shop.Description
                        : (primaryService?.Description ?? "Atendimento com hora marcada, técnica apurada e ambiente pensado para si."),
                    Description = shop.Description,
                    ImageUrl = shop.ImageUrl,
                    GalleryImages = shop.ImageUrls?.ToList() ?? [],
                    OpeningTime = FormatTimeSpan(shop.OpeningTime, "09:00"),
                    ClosingTime = closingFormatted,
                    OpenUntil = closingFormatted,
                    AcceptsPix = shop.AcceptsPix,
                    AcceptsCash = shop.AcceptsCash,
                    AcceptsMbWay = shop.AcceptsMbWay,
                    Latitude = resolvedLat,
                    Longitude = resolvedLng,
                    DistanceKm = distanceKm,
                    AverageRating = avgRating,
                    TotalReviews = totalReviews,
                    StartingPrice = startingPrice,
                    NextSlots = upcomingSlots.Take(4).ToList(),
                    TotalAvailableSlotsToday = allShopSlotsToday.Count,
                    AvailableBenches = availableBenchesNow,
                    PrimaryBarberId = primaryBarber?.Id,
                    PrimaryBarberName = primaryBarber?.Name,
                    PrimaryServiceId = primaryService?.Id,
                    PrimaryServiceName = primaryService?.Name
                });
        }

        // Sorting
        var sortBy = (filter.SortBy ?? string.Empty).Trim().ToLowerInvariant();
        radarItems = sortBy switch
        {
            "distance" => radarItems
                .OrderBy(x => x.DistanceKm ?? double.MaxValue)
                .ThenByDescending(x => x.AverageRating)
                .ToList(),
            "rating" => radarItems
                .OrderByDescending(x => x.AverageRating)
                .ThenByDescending(x => x.TotalReviews)
                .ToList(),
            "slot" => radarItems
                .OrderBy(x => x.NextSlots.FirstOrDefault() ?? "99:99")
                .ThenByDescending(x => x.TotalAvailableSlotsToday)
                .ToList(),
            _ => radarItems
                .OrderByDescending(x => x.TotalAvailableSlotsToday)
                .ThenByDescending(x => x.AverageRating)
                .ToList()
        };

        var totalSlotsGlobal = radarItems.Sum(x => x.TotalAvailableSlotsToday);
        var totalBenchesGlobal = radarItems.Sum(x => x.AvailableBenches);
        var totalCount = radarItems.Count;

        var pagedItems = radarItems
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return Result.Success(new BarberShopRadarResponseDto
        {
            Items = pagedItems,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount,
            TotalAvailableSlotsToday = totalSlotsGlobal,
            TotalAvailableBenchesNow = totalBenchesGlobal
        });
    }

    public async Task<Result<BarberShopDto>> GetByIdAsync(int id)
    {
        var barberShop = await repository.GetBarberShopById(id);
        if (barberShop == null)
            return Result.Failure<BarberShopDto>(Error.NotFound("BarberShop.NotFound", $"BarberShop with ID {id} was not found."));

        return Result.Success(ToDto(barberShop));
    }

    public async Task<Result<BarberShopDashboardDto>> GetDashboardAsync(int id, DateOnly? fromDate = null, DateOnly? toDate = null)
    {
        if (!currentUserService.IsAdmin() && currentUserService.GetBarberShopId() != id)
            return Result.Failure<BarberShopDashboardDto>(Error.Forbidden("BarberShop.Forbidden", "You can only access the dashboard of your own BarberShop."));

        if (!await repository.ExistsAsync(id))
            return Result.Failure<BarberShopDashboardDto>(Error.NotFound("BarberShop.NotFound", $"BarberShop with ID {id} was not found."));

        if (fromDate.HasValue && toDate.HasValue && fromDate.Value > toDate.Value)
            return Result.Failure<BarberShopDashboardDto>(Error.Validation("BarberShop.InvalidDateRange", "fromDate cannot be after toDate."));

        var dashboard = await repository.GetDashboardMetricsAsync(id, fromDate, toDate);
        return Result.Success(dashboard);
    }

    public async Task<Result<BarberShopDto>> CreateAsync(BsCreateDto dto)
    {
        var styleCat = ParseStyleCategory(dto.StyleCategory);
        TimeSpan.TryParse(dto.OpeningTime, out var openTime);
        TimeSpan.TryParse(dto.ClosingTime, out var closeTime);

        var (resolvedLat, resolvedLng, resolvedNb, resolvedCt) =
            await PortugalGeocoder.ResolveCoordinatesAsync(
                dto.Address,
                dto.Latitude,
                dto.Longitude,
                dto.Neighborhood,
                dto.City);

        var barberShop = new BarberShop
        {
            Name = dto.Name,
            Address = dto.Address,
            Neighborhood = !string.IsNullOrWhiteSpace(resolvedNb) ? resolvedNb : ExtractNeighborhood(dto.Address),
            City = !string.IsNullOrWhiteSpace(resolvedCt) ? resolvedCt : "Lisboa",
            PhoneNumber = dto.PhoneNumber,
            Email = dto.Email,
            StyleCategory = styleCat,
            StyleTag = !string.IsNullOrWhiteSpace(dto.StyleTag) ? dto.StyleTag : ResolveDefaultStyleTag(styleCat),
            Description = dto.Description,
            OpeningTime = openTime == TimeSpan.Zero ? new TimeSpan(9, 0, 0) : openTime,
            ClosingTime = closeTime == TimeSpan.Zero ? new TimeSpan(20, 0, 0) : closeTime,
            AcceptsCash = dto.AcceptsCash,
            AcceptsMbWay = dto.AcceptsMbWay,
            AcceptsPix = dto.AcceptsPix,
            Latitude = resolvedLat,
            Longitude = resolvedLng,
            ImageUrl = dto.ImageUrl,
            ImageUrls = dto.GalleryImages?.ToList() ?? []
        };

        await repository.CreateBarberShop(barberShop);
        return Result.Success(ToDto(barberShop));
    }

    public async Task<Result> UpdateAsync(int id, BarberShopDto dto)
    {
        if (id != dto.Id)
            return Result.Failure(Error.Validation("BarberShop.IdMismatch", "Route ID does not match payload ID."));

        if (!currentUserService.IsAdmin() && currentUserService.GetBarberShopId() != id)
            return Result.Failure(Error.Forbidden("BarberShop.Forbidden", "You can only update your own BarberShop."));

        var barberShop = await repository.GetBarberShopById(id);
        if (barberShop == null)
            return Result.Failure(Error.NotFound("BarberShop.NotFound", $"BarberShop with ID {id} was not found."));

        var addressChanged = !string.Equals(barberShop.Address, dto.Address, StringComparison.OrdinalIgnoreCase);

        barberShop.Name = dto.Name;
        barberShop.Address = dto.Address;
        barberShop.PhoneNumber = dto.PhoneNumber;
        barberShop.Email = dto.Email;

        if (!string.IsNullOrWhiteSpace(dto.Neighborhood))
            barberShop.Neighborhood = dto.Neighborhood;

        if (!string.IsNullOrWhiteSpace(dto.City))
            barberShop.City = dto.City;

        if (!string.IsNullOrWhiteSpace(dto.StyleCategory))
            barberShop.StyleCategory = ParseStyleCategory(dto.StyleCategory);

        if (!string.IsNullOrWhiteSpace(dto.StyleTag))
            barberShop.StyleTag = dto.StyleTag;

        if (!string.IsNullOrWhiteSpace(dto.Description) || !string.IsNullOrWhiteSpace(dto.Bio))
            barberShop.Description = !string.IsNullOrWhiteSpace(dto.Description) ? dto.Description : dto.Bio;

        if (TimeSpan.TryParse(dto.OpeningTime, out var openTime))
            barberShop.OpeningTime = openTime;

        var closingRaw = !string.IsNullOrWhiteSpace(dto.ClosingTime) ? dto.ClosingTime : dto.OpenUntil;
        if (TimeSpan.TryParse(closingRaw, out var closeTime))
            barberShop.ClosingTime = closeTime;

        barberShop.AcceptsCash = dto.AcceptsCash;
        barberShop.AcceptsMbWay = dto.AcceptsMbWay;
        barberShop.AcceptsPix = dto.AcceptsPix;

        if (!string.IsNullOrWhiteSpace(dto.Latitude) && !string.IsNullOrWhiteSpace(dto.Longitude))
        {
            barberShop.Latitude = dto.Latitude;
            barberShop.Longitude = dto.Longitude;
        }
        else if (addressChanged || !PortugalGeocoder.IsValidCoordinate(barberShop.Latitude) || !PortugalGeocoder.IsValidCoordinate(barberShop.Longitude))
        {
            var (resolvedLat, resolvedLng, resolvedNb, resolvedCt) =
                await PortugalGeocoder.ResolveCoordinatesAsync(
                    dto.Address,
                    null,
                    null,
                    dto.Neighborhood,
                    dto.City);
            barberShop.Latitude = resolvedLat;
            barberShop.Longitude = resolvedLng;
            if (!string.IsNullOrWhiteSpace(resolvedNb) && string.IsNullOrWhiteSpace(dto.Neighborhood))
                barberShop.Neighborhood = resolvedNb;
            if (!string.IsNullOrWhiteSpace(resolvedCt) && string.IsNullOrWhiteSpace(dto.City))
                barberShop.City = resolvedCt;
        }

        if (!string.IsNullOrWhiteSpace(dto.ImageUrl))
            barberShop.ImageUrl = dto.ImageUrl;

        if (dto.GalleryImages != null)
            barberShop.ImageUrls = dto.GalleryImages.ToList();

        await repository.UpdateBarberShop(barberShop);
        return Result.Success();
    }

    public async Task<Result> DeleteAsync(int id)
    {
        if (!currentUserService.IsAdmin())
            return Result.Failure(Error.Forbidden("BarberShop.Forbidden", "Only administrators can delete a BarberShop."));

        var barberShop = await repository.GetBarberShopById(id);
        if (barberShop == null)
            return Result.Failure(Error.NotFound("BarberShop.NotFound", $"BarberShop with ID {id} was not found."));

        await repository.DeleteBarberShop(id);
        return Result.Success();
    }

    private static BarberShopDto ToDto(BarberShop barberShop)
    {
        var reviews = barberShop.Reviews;
        var count = reviews?.Count ?? 0;
        var avg = count > 0 ? Math.Round(reviews!.Average(r => (double)r.Rating), 2) : 0;
        var closingFormatted = FormatTimeSpan(barberShop.ClosingTime, "20:00");

        return new BarberShopDto
        {
            Id = barberShop.Id,
            Name = barberShop.Name,
            Address = barberShop.Address,
            Neighborhood = !string.IsNullOrWhiteSpace(barberShop.Neighborhood)
                ? barberShop.Neighborhood
                : ExtractNeighborhood(barberShop.Address),
            City = !string.IsNullOrWhiteSpace(barberShop.City) ? barberShop.City : "São Paulo",
            PhoneNumber = barberShop.PhoneNumber,
            Email = barberShop.Email,
            StyleCategory = ResolveFrontendCategoryKey(barberShop.StyleCategory, barberShop.StyleTag),
            StyleTag = !string.IsNullOrWhiteSpace(barberShop.StyleTag)
                ? barberShop.StyleTag
                : ResolveDefaultStyleTag(barberShop.StyleCategory),
            Description = barberShop.Description,
            Bio = barberShop.Description,
            OpeningTime = FormatTimeSpan(barberShop.OpeningTime, "09:00"),
            ClosingTime = closingFormatted,
            OpenUntil = closingFormatted,
            AcceptsCash = barberShop.AcceptsCash,
            AcceptsMbWay = barberShop.AcceptsMbWay,
            AcceptsPix = barberShop.AcceptsPix,
            Latitude = barberShop.Latitude,
            Longitude = barberShop.Longitude,
            ImageUrl = barberShop.ImageUrl,
            GalleryImages = barberShop.ImageUrls?.ToList() ?? [],
            BarbersIds = barberShop.Barbers?.Select(b => b.Id).ToList(),
            AverageRating = avg,
            TotalReviews = count
        };
    }

    private static string FormatTimeSpan(TimeSpan ts, string fallback) =>
        ts == TimeSpan.Zero ? fallback : ts.ToString(@"hh\:mm");

    private static string ExtractNeighborhood(string address)
    {
        if (string.IsNullOrWhiteSpace(address))
            return string.Empty;

        var parts = address.Split([',', '-'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return parts.Length >= 2 ? parts[1] : address;
    }

    private static StyleCategory ParseStyleCategory(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return StyleCategory.Classic;

        if (Enum.TryParse<StyleCategory>(raw, true, out var parsed))
            return parsed;

        return raw.Trim().ToLowerInvariant() switch
        {
            "classica" or "clássica" => StyleCategory.Classic,
            "street" => StyleCategory.Street,
            "minimalista" => StyleCategory.Minimalist,
            "moderna" or "modern" => StyleCategory.Modern,
            "vintage" => StyleCategory.Vintage,
            "luxury" or "luxo" => StyleCategory.Luxury,
            _ => StyleCategory.Classic
        };
    }

    private static string ResolveFrontendCategoryKey(StyleCategory category, string? styleTag)
    {
        if (!string.IsNullOrWhiteSpace(styleTag))
        {
            var lower = styleTag.ToLowerInvariant();
            if (lower.Contains("street")) return "street";
            if (lower.Contains("minimal")) return "minimalista";
            if (lower.Contains("clássic") || lower.Contains("classic")) return "classica";
        }

        return category switch
        {
            StyleCategory.Street or StyleCategory.Trendy => "street",
            StyleCategory.Minimalist or StyleCategory.Modern => "minimalista",
            _ => "classica"
        };
    }

    private static string ResolveDefaultStyleTag(StyleCategory category) =>
        category switch
        {
            StyleCategory.Street or StyleCategory.Trendy => "Street & Vinil",
            StyleCategory.Minimalist or StyleCategory.Modern => "Minimalista & Tech",
            _ => "Clássica & Speakeasy"
        };

    private static bool TryParseCoordinate(string? raw, out double value)
    {
        value = 0;
        if (string.IsNullOrWhiteSpace(raw))
            return false;

        return double.TryParse(raw.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out value);
    }

    private static double CalculateHaversineKm(double lat1, double lon1, double lat2, double lon2)
    {
        const double R = 6371.0;
        var dLat = ToRadians(lat2 - lat1);
        var dLon = ToRadians(lon2 - lon1);
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return R * c;
    }

    private static double ToRadians(double deg) => deg * (Math.PI / 180.0);
}
