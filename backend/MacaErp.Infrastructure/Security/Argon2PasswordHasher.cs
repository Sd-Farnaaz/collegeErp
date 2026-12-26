using System.Security.Cryptography;
using System.Text;
using Isopoh.Cryptography.Argon2;
using MacaErp.Core.Interfaces;

namespace MacaErp.Infrastructure.Security;

/// <summary>
/// Argon2id password hasher producing PHC-format hashes ($argon2id$...) per Blueprint v2.0.
/// Tuned to OWASP interactive baseline (19 MiB, t=2, p=1) so free-tier CPUs stay responsive (~250ms)
/// while still verifying any previously generated hashes transparently.
/// </summary>
public class Argon2PasswordHasher : IPasswordHasher
{
    public string Hash(string plainPassword)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(plainPassword);
        var config = new Argon2Config
        {
            Type = Argon2Type.HybridAddressing, // Argon2id
            Version = Argon2Version.Nineteen,
            TimeCost = 2,
            MemoryCost = 19456, // 19 MiB (OWASP interactive recommendation)
            Lanes = 1,
            Threads = 1,
            HashLength = 32,
            Salt = RandomNumberGenerator.GetBytes(16),
            Password = Encoding.UTF8.GetBytes(plainPassword)
        };
        using var argon2 = new Argon2(config);
        using var hash = argon2.Hash();
        return config.EncodeString(hash.Buffer);
    }

    public bool Verify(string plainPassword, string hashedPassword)
    {
        if (string.IsNullOrWhiteSpace(plainPassword) || string.IsNullOrWhiteSpace(hashedPassword))
            return false;

        return Argon2.Verify(hashedPassword, plainPassword);
    }
}
