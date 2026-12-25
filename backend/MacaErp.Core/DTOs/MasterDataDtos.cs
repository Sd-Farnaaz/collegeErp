using MacaErp.Core.Entities;

namespace MacaErp.Core.DTOs;

// ---- HD-02: Academic Structure & NEP Matrix ----
public record CreateSessionRequest(string SessionLabel, AcademicTerm Term, DateOnly StartDate, DateOnly EndDate);

public record CreateCohortRequest(
    ProgrammeCode ProgrammeCode,
    StudyYear Year,
    short Semester,
    char Division,
    string[]? Batches,
    int IntakeCap,
    Guid? CoordinatorId);

public record CohortDto(
    Guid Id,
    string ProgrammeCode,
    string Year,
    short Semester,
    char Division,
    string[] Batches,
    int IntakeCap,
    Guid? CoordinatorId,
    bool IsActive);

public record CreateSubjectRequest(
    string Code,
    string Name,
    string ShortName,
    ProgrammeCode ProgrammeCode,
    StudyYear Year,
    short Semester,
    decimal Credits,
    SubjectType SubjectType,
    NepCategory NepCategory,
    short TheoryHrsPerWeek,
    short PracticalHrsPerWeek);

public record SubjectDto(
    Guid Id,
    string Code,
    string Name,
    string ShortName,
    string ProgrammeCode,
    string Year,
    short Semester,
    decimal Credits,
    string SubjectType,
    string NepCategory,
    short TheoryHrsPerWeek,
    short PracticalHrsPerWeek,
    bool IsActive);

// ---- HD-04: Faculty Directory & Load Caps ----
public record CreateFacultyRequest(
    string EmployeeId,
    string FullName,
    string Email,
    string Designation,
    string? OfficeRoom,
    string Qualification,
    string Specialization,
    DateOnly JoiningDate,
    short MaxWeeklyLoad,
    string[]? PermissionFlags,
    string Phone);

public record UpdateFacultyRequest(
    string Designation,
    string? OfficeRoom,
    string Qualification,
    string Specialization,
    short MaxWeeklyLoad,
    string[]? PermissionFlags,
    string Phone,
    FacultyStatus Status);

public record FacultyDto(
    Guid Id,
    Guid UserId,
    string EmployeeId,
    string FullName,
    string Email,
    string Designation,
    string? OfficeRoom,
    string Qualification,
    string Specialization,
    DateOnly JoiningDate,
    short MaxWeeklyLoad,
    int CurrentWeeklyLoad,
    string LoadStatus,          // ok | amber | overloaded
    string[] PermissionFlags,
    string Phone,
    string Status,
    bool IsActive);

public record CreatedAccountResponse<T>(T Profile, string TemporaryPassword, bool MustResetPassword);

// ---- HD-03: Student Onboarding & Bulk CSV Import ----
public record CreateStudentRequest(
    string CollegePrn,
    string? UniversityPrn,
    string RollNo,
    string FullName,
    string Email,
    DateOnly Dob,
    Gender Gender,
    string? BloodGroup,
    Guid CohortId,
    Guid SessionId,
    string Batch,
    string AdmissionYear,
    DateOnly? EnrolledOn,
    string Phone,
    string? Address,
    string? City,
    string GuardianName,
    string GuardianRelation,
    string ParentPhone,
    string? FundingType);

public record StudentDto(
    Guid Id,
    Guid UserId,
    string CollegePrn,
    string? UniversityPrn,
    string RollNo,
    string FullName,
    string Email,
    Guid CohortId,
    string Batch,
    string AdmissionYear,
    DateOnly EnrolledOn,
    string Phone,
    string GuardianName,
    string ParentPhone,         // Masked if non-HOD
    string Status,
    bool IsActive);

public record CsvImportRowError(int RowNumber, string Identifier, string Field, string Message);

public record CsvImportPreviewResult(
    bool DryRun,
    int TotalRows,
    int ValidCount,
    int ErrorCount,
    List<CsvImportRowError> Errors,
    List<CreatedStudentCredential> CreatedCredentials);

public record CreatedStudentCredential(string CollegePrn, string Email, string TemporaryPassword);

// ---- HD-05: Subject-to-Faculty Allocation ----
public record CreateAllocationRequest(
    Guid SessionId,
    Guid SubjectId,
    Guid CohortId,
    string? Batch,
    Guid? TheoryFacultyId,
    Guid? LabFacultyId,
    short WeeklyHrs,
    string? OverrideNote);

public record AllocationDto(
    Guid Id,
    Guid SessionId,
    Guid SubjectId,
    string SubjectCode,
    string SubjectName,
    Guid CohortId,
    string CohortLabel,
    string? Batch,
    Guid? TheoryFacultyId,
    string? TheoryFacultyName,
    Guid? LabFacultyId,
    string? LabFacultyName,
    short WeeklyHrs,
    string? OverrideNote,
    bool IsActive);
