using Isopoh.Cryptography.Argon2;
using MacaErp.Core.Interfaces;

namespace MacaErp.Infrastructure.Security;

/// <summary>
/// Argon2id password hasher producing PHC-format hashes ($argon2id$...) per Blueprint v2.0.
/// </summary>
public class Argon2PasswordHasher : IPasswordHasher
{
    public string Hash(string plainPassword)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(plainPassword);
        return Argon2.Hash(plainPassword);
    }

    public bool Verify(string plainPassword, string hashedPassword)
    {
        if (string.IsNullOrWhiteSpace(plainPassword) || string.IsNullOrWhiteSpace(hashedPassword))
            return false;

        return Argon2.Verify(hashedPassword, plainPassword);
    }
}
