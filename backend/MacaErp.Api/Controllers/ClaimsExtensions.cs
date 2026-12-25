using System.Security.Claims;

namespace MacaErp.Api.Controllers;

public static class ClaimsExtensions
{
    public static Guid? GetDepartmentId(this ClaimsPrincipal user)
        => Guid.TryParse(user.FindFirst("department_id")?.Value, out var id) ? id : null;

    public static Guid? GetUserId(this ClaimsPrincipal user)
        => Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    public static string GetRole(this ClaimsPrincipal user)
        => user.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

    public static bool HasPermissionFlag(this ClaimsPrincipal user, string flag)
        => user.FindAll("perm_flag").Any(c => string.Equals(c.Value, flag, StringComparison.OrdinalIgnoreCase));
}
