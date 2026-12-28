using System.Text.RegularExpressions;
using MacaErp.Core.Entities;

namespace MacaErp.Core.Engines;

/// <summary>
/// Pure domain engines for Module 5 &amp; 6:
/// - LLE Auto-Scoring &amp; Timer Validation
/// - FYP Jaccard Title Similarity Detection
/// - Quick Roll-No List Parser ("1, 2, 3, 5-8")
/// </summary>
public static partial class Module5And6Engines
{
    private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "a", "an", "the", "of", "for", "in", "on", "to", "and", "or", "with", "using", "based", "system", "app", "application", "web"
    };

    [GeneratedRegex(@"[^a-z0-9\s]")]
    private static partial Regex NonAlphaNumRegex();

    public static bool IsCorrectMcqAnswer(LleQuestion q, string? submitted)
    {
        if (q.Type != LleQuestionType.Mcq || string.IsNullOrWhiteSpace(q.CorrectAnswer) || string.IsNullOrWhiteSpace(submitted))
            return false;
        return string.Equals(submitted.Trim(), q.CorrectAnswer.Trim(), StringComparison.OrdinalIgnoreCase);
    }

    public static string? GetSubmittedAnswer(LleQuestion q, IDictionary<string, string> answers)
    {
        if (answers.TryGetValue(q.Id.ToString(), out var submitted))
            return submitted;
        if (answers.TryGetValue(q.OrderNo.ToString(), out submitted))
            return submitted;
        return null;
    }

    public static decimal ComputeAutoScore(IEnumerable<LleQuestion> questions, IDictionary<string, string> answers)
    {
        decimal score = 0m;
        foreach (var q in questions)
        {
            if (q.Type != LleQuestionType.Mcq || string.IsNullOrWhiteSpace(q.CorrectAnswer))
                continue;

            var submitted = GetSubmittedAnswer(q, answers);
            if (IsCorrectMcqAnswer(q, submitted))
                score += q.Marks;
        }
        return Math.Round(score, 2);
    }

    public static bool IsWithinTimer(DateTimeOffset startedAt, int durationMinutes, DateTimeOffset submittedAt, int graceSeconds = 60)
        => submittedAt <= startedAt.AddMinutes(durationMinutes).AddSeconds(graceSeconds);

    public static (decimal MaxScore, string? ClosestTitle) FindHighestJaccardSimilarity(string candidateTitle, IEnumerable<string> existingTitles)
    {
        var candTokens = Tokenize(candidateTitle);
        if (candTokens.Count == 0) return (0m, null);

        decimal best = 0m;
        string? closest = null;
        foreach (var title in existingTitles)
        {
            var otherTokens = Tokenize(title);
            if (otherTokens.Count == 0) continue;
            var intersection = candTokens.Intersect(otherTokens, StringComparer.OrdinalIgnoreCase).Count();
            var union = candTokens.Union(otherTokens, StringComparer.OrdinalIgnoreCase).Count();
            if (union == 0) continue;
            var jaccard = Math.Round((decimal)intersection / union * 100m, 2);
            if (jaccard > best)
            {
                best = jaccard;
                closest = title;
            }
        }
        return (best, closest);
    }

    private static HashSet<string> Tokenize(string text)
    {
        var cleaned = NonAlphaNumRegex().Replace(text.ToLowerInvariant(), " ");
        return cleaned
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(t => t.Length >= 2 && !StopWords.Contains(t))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
    }

    /// <summary>
    /// Parses quick roll input like "1, 2, 3, 5-8, 26" into normalized roll strings.
    /// </summary>
    public static HashSet<string> ParsePresentRollNos(string input)
    {
        var result = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        if (string.IsNullOrWhiteSpace(input)) return result;

        var parts = input.Split([',', ';', ' ', '\n', '\r', '\t'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        foreach (var part in parts)
        {
            if (part.Contains('-') && part.Split('-') is [var aStr, var bStr] &&
                int.TryParse(aStr.Trim(), out var start) && int.TryParse(bStr.Trim(), out var end) &&
                start <= end && end - start <= 200)
            {
                for (var n = start; n <= end; n++) result.Add(n.ToString());
            }
            else
            {
                result.Add(part.TrimStart('0').Length == 0 ? "0" : part.Trim().TrimStart('0'));
                result.Add(part.Trim());
            }
        }
        return result;
    }

    public static bool RollMatches(string studentRollNo, HashSet<string> presentSet)
    {
        var raw = studentRollNo.Trim();
        var trimmedZero = raw.TrimStart('0');
        return presentSet.Contains(raw) || presentSet.Contains(trimmedZero.Length == 0 ? "0" : trimmedZero);
    }
}
