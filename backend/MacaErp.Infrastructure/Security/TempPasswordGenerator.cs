using System.Security.Cryptography;

namespace MacaErp.Infrastructure.Security;

/// <summary>
/// Generates strong random temporary passwords for HOD-issued Student &amp; Faculty accounts.
/// Always paired with `must_reset_pw = true`.
/// </summary>
public static class TempPasswordGenerator
{
    private const string Upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private const string Lower = "abcdefghijkmnopqrstuvwxyz";
    private const string Digits = "23456789";
    private const string Symbols = "@#$!";
    private static readonly string All = Upper + Lower + Digits + Symbols;

    public static string Generate(int length = 12)
    {
        var chars = new char[Math.Max(length, 10)];
        chars[0] = Upper[RandomNumberGenerator.GetInt32(Upper.Length)];
        chars[1] = Lower[RandomNumberGenerator.GetInt32(Lower.Length)];
        chars[2] = Digits[RandomNumberGenerator.GetInt32(Digits.Length)];
        chars[3] = Symbols[RandomNumberGenerator.GetInt32(Symbols.Length)];
        for (var i = 4; i < chars.Length; i++)
        {
            chars[i] = All[RandomNumberGenerator.GetInt32(All.Length)];
        }
        RandomNumberGenerator.Shuffle(chars.AsSpan());
        return new string(chars);
    }
}
