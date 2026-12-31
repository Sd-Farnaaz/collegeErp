namespace MacaErp.Core.DTOs;

public record LoginRequest(string Identifier, string Password, string? DeviceLabel);

public record ResetPasswordRequest(string CurrentPassword, string NewPassword);

public record AuthUserDto(
    Guid Id,
    Guid DepartmentId,
    string LoginId,
    string Email,
    string FullName,
    string Role,
    bool MustResetPassword,
    string[] PermissionFlags);

public record AuthResponse(
    string AccessToken,
    DateTimeOffset ExpiresAtUtc,
    AuthUserDto User,
    string? RefreshToken = null);

public record RefreshTokenRequest(string? RefreshToken = null);

public record DepartmentDto(Guid Id, string Code, string Name);

public record AcademicSessionDto(
    Guid Id,
    string SessionLabel,
    string Term,
    DateOnly StartDate,
    DateOnly EndDate,
    bool IsActive);
