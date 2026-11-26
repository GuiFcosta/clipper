using System.Globalization;
using System.Text.Json;

namespace Clipper.Api.Common;

public static class PortugalGeocoder
{
    private static readonly HttpClient HttpClient = CreateHttpClient();

    private static HttpClient CreateHttpClient()
    {
        var client = new HttpClient
        {
            Timeout = TimeSpan.FromSeconds(3.5)
        };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("ClipperApp/1.0 (https://clipper.pt)");
        client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("pt-PT,pt;q=0.9");
        return client;
    }

    private static readonly (string Keyword, string Lat, string Lng, string City, string Neighborhood)[] KnownLocations =
    [
        ("avenida da liberdade", "38.7203", "-9.1464", "Lisboa", "Avenida da Liberdade"),
        ("chiado", "38.7107", "-9.1421", "Lisboa", "Chiado"),
        ("príncipe real", "38.7161", "-9.1486", "Lisboa", "Príncipe Real"),
        ("principe real", "38.7161", "-9.1486", "Lisboa", "Príncipe Real"),
        ("bairro alto", "38.7138", "-9.1455", "Lisboa", "Bairro Alto"),
        ("cais do sodré", "38.7069", "-9.1445", "Lisboa", "Cais do Sodré"),
        ("cais do sodre", "38.7069", "-9.1445", "Lisboa", "Cais do Sodré"),
        ("parque das nações", "38.7686", "-9.0945", "Lisboa", "Parque das Nações"),
        ("parque das nacoes", "38.7686", "-9.0945", "Lisboa", "Parque das Nações"),
        ("alvalade", "38.7534", "-9.1438", "Lisboa", "Alvalade"),
        ("campo de ourique", "38.7167", "-9.1667", "Lisboa", "Campo de Ourique"),
        ("saldanha", "38.7336", "-9.1451", "Lisboa", "Saldanha"),
        ("marquês de pombal", "38.7253", "-9.1500", "Lisboa", "Marquês de Pombal"),
        ("marques de pombal", "38.7253", "-9.1500", "Lisboa", "Marquês de Pombal"),
        ("alcântara", "38.7058", "-9.1742", "Lisboa", "Alcântara"),
        ("alcantara", "38.7058", "-9.1742", "Lisboa", "Alcântara"),
        ("belém", "38.6976", "-9.2064", "Lisboa", "Belém"),
        ("belem", "38.6976", "-9.2064", "Lisboa", "Belém"),
        ("baixa", "38.7115", "-9.1369", "Lisboa", "Baixa"),
        ("arroios", "38.7295", "-9.1355", "Lisboa", "Arroios"),
        ("benfica", "38.7486", "-9.2008", "Lisboa", "Benfica"),
        ("cedofeita", "41.1558", "-8.6186", "Porto", "Cedofeita"),
        ("boavista", "41.1579", "-8.6291", "Porto", "Boavista"),
        ("foz do douro", "41.1519", "-8.6744", "Porto", "Foz do Douro"),
        ("ribeira", "41.1408", "-8.6131", "Porto", "Ribeira"),
        ("aliados", "41.1485", "-8.6109", "Porto", "Aliados"),
        ("santa catarina", "41.1496", "-8.6061", "Porto", "Baixa do Porto"),
        ("matosinhos", "41.1844", "-8.6963", "Matosinhos", "Matosinhos"),
        ("vila nova de gaia", "41.1336", "-8.6174", "Vila Nova de Gaia", "Gaia"),
        ("gaia", "41.1336", "-8.6174", "Vila Nova de Gaia", "Gaia"),
        ("cascais", "38.6979", "-9.4215", "Cascais", "Cascais"),
        ("oeiras", "38.6910", "-9.3109", "Oeiras", "Oeiras"),
        ("sintra", "38.8029", "-9.3817", "Sintra", "Sintra"),
        ("almada", "38.6790", "-9.1569", "Almada", "Almada"),
        ("amadora", "38.7595", "-9.2244", "Amadora", "Amadora"),
        ("braga", "41.5454", "-8.4265", "Braga", "Centro"),
        ("coimbra", "40.2033", "-8.4103", "Coimbra", "Centro"),
        ("faro", "37.0194", "-7.9304", "Faro", "Centro"),
        ("aveiro", "40.6405", "-8.6538", "Aveiro", "Centro"),
        ("setúbal", "38.5244", "-8.8882", "Setúbal", "Centro"),
        ("setubal", "38.5244", "-8.8882", "Setúbal", "Centro"),
        ("leiria", "39.7436", "-8.8071", "Leiria", "Centro"),
        ("viseu", "40.6566", "-7.9125", "Viseu", "Centro"),
        ("guimarães", "41.4425", "-8.2918", "Guimarães", "Centro"),
        ("guimaraes", "41.4425", "-8.2918", "Guimarães", "Centro"),
        ("évora", "38.5714", "-7.9093", "Évora", "Centro"),
        ("evora", "38.5714", "-7.9093", "Évora", "Centro"),
        ("funchal", "32.6669", "-16.9241", "Funchal", "Centro"),
        ("porto", "41.1496", "-8.6110", "Porto", "Baixa do Porto"),
        ("lisboa", "38.7223", "-9.1393", "Lisboa", "Centro")
    ];

    public static async Task<(string Latitude, string Longitude, string? Neighborhood, string? City)> ResolveCoordinatesAsync(
        string? address,
        string? existingLat = null,
        string? existingLng = null,
        string? existingNeighborhood = null,
        string? existingCity = null)
    {
        if (IsValidCoordinate(existingLat) && IsValidCoordinate(existingLng))
        {
            return (existingLat!.Trim(), existingLng!.Trim(), existingNeighborhood, existingCity);
        }

        var cleanAddress = (address ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanAddress))
        {
            return ("38.7223", "-9.1393", existingNeighborhood ?? "Chiado", existingCity ?? "Lisboa");
        }

        // 1. Try OpenStreetMap Nominatim in Portugal first
        try
        {
            var queryWithCountry = cleanAddress.Contains("Portugal", StringComparison.OrdinalIgnoreCase)
                ? cleanAddress
                : $"{cleanAddress}, Portugal";

            var url = $"https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=pt&addressdetails=1&limit=1&q={Uri.EscapeDataString(queryWithCountry)}";
            using var response = await HttpClient.GetAsync(url);
            if (response.IsSuccessStatusCode)
            {
                await using var stream = await response.Content.ReadAsStreamAsync();
                using var doc = await JsonDocument.ParseAsync(stream);
                if (doc.RootElement.ValueKind == JsonValueKind.Array && doc.RootElement.GetArrayLength() > 0)
                {
                    var first = doc.RootElement[0];
                    var lat = first.TryGetProperty("lat", out var latProp) ? latProp.GetString() : null;
                    var lon = first.TryGetProperty("lon", out var lonProp) ? lonProp.GetString() : null;

                    string? detectedNeighborhood = existingNeighborhood;
                    string? detectedCity = existingCity;

                    if (first.TryGetProperty("address", out var addrEl) && addrEl.ValueKind == JsonValueKind.Object)
                    {
                        detectedNeighborhood ??= TryGetFirstString(addrEl, "suburb", "neighbourhood", "quarter", "city_district", "borough", "town");
                        detectedCity ??= TryGetFirstString(addrEl, "city", "town", "municipality", "county", "state_district");
                    }

                    if (IsValidCoordinate(lat) && IsValidCoordinate(lon))
                    {
                        return (lat!, lon!, detectedNeighborhood, detectedCity ?? "Lisboa");
                    }
                }
            }
        }
        catch
        {
            // Ignore network errors or offline test environment and fall back to local dictionary
        }

        // 2. Fallback: match known Portuguese neighborhoods/cities
        var lower = cleanAddress.ToLowerInvariant();
        foreach (var item in KnownLocations)
        {
            if (lower.Contains(item.Keyword))
            {
                return (
                    item.Lat,
                    item.Lng,
                    string.IsNullOrWhiteSpace(existingNeighborhood) ? item.Neighborhood : existingNeighborhood,
                    string.IsNullOrWhiteSpace(existingCity) ? item.City : existingCity
                );
            }
        }

        // Deterministic slight offset around Lisbon center so multiple custom addresses don't stack on the exact same pixel
        var hash = Math.Abs(cleanAddress.GetHashCode());
        var latOffset = ((hash % 200) - 100) * 0.00018;
        var lngOffset = (((hash / 200) % 200) - 100) * 0.00018;
        var fallbackLat = (38.7223 + latOffset).ToString("F6", CultureInfo.InvariantCulture);
        var fallbackLng = (-9.1393 + lngOffset).ToString("F6", CultureInfo.InvariantCulture);

        return (
            fallbackLat,
            fallbackLng,
            string.IsNullOrWhiteSpace(existingNeighborhood) ? ExtractNeighborhoodFromAddress(cleanAddress) : existingNeighborhood,
            string.IsNullOrWhiteSpace(existingCity) ? "Lisboa" : existingCity
        );
    }

    public static bool IsValidCoordinate(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return false;

        return double.TryParse(raw.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out var val) &&
               Math.Abs(val) > 0.001;
    }

    private static string? TryGetFirstString(JsonElement obj, params string[] keys)
    {
        foreach (var k in keys)
        {
            if (obj.TryGetProperty(k, out var prop) && prop.ValueKind == JsonValueKind.String)
            {
                var str = prop.GetString();
                if (!string.IsNullOrWhiteSpace(str))
                    return str;
            }
        }
        return null;
    }

    private static string ExtractNeighborhoodFromAddress(string address)
    {
        var parts = address.Split([',', '-'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return parts.Length >= 2 ? parts[1] : "Centro";
    }
}
