using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace MacaErp.Api.Serialization;

/// <summary>
/// Accepts both "HH:mm" and "HH:mm:ss" (and fractional seconds) for TimeOnly inputs,
/// eliminating strict client format errors on timetable endpoints.
/// </summary>
public sealed class FlexibleTimeOnlyConverter : JsonConverter<TimeOnly>
{
    private static readonly string[] AcceptedFormats =
        ["HH:mm", "HH:mm:ss", "H:mm", "H:mm:ss", "HH:mm:ss.fff", "HH:mm:ss.fffffff"];

    public override TimeOnly Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var raw = reader.GetString()?.Trim();
        if (string.IsNullOrWhiteSpace(raw))
            throw new JsonException("Time value cannot be empty.");

        if (TimeOnly.TryParseExact(raw, AcceptedFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var exact))
            return exact;

        if (TimeOnly.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed))
            return parsed;

        throw new JsonException($"Invalid time format '{raw}'. Expected HH:mm or HH:mm:ss.");
    }

    public override void Write(Utf8JsonWriter writer, TimeOnly value, JsonSerializerOptions options)
        => writer.WriteStringValue(value.ToString("HH:mm:ss", CultureInfo.InvariantCulture));
}
