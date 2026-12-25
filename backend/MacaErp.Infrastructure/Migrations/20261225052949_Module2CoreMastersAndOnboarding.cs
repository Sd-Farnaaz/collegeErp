using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MacaErp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Module2CoreMastersAndOnboarding : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "faculty",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    employee_id = table.Column<string>(type: "character varying(25)", maxLength: 25, nullable: false),
                    full_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    designation = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    office_room = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    qualification = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    specialization = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    joining_date = table.Column<DateOnly>(type: "date", nullable: false),
                    max_weekly_load = table.Column<short>(type: "smallint", nullable: false),
                    permission_flags = table.Column<string[]>(type: "text[]", nullable: false),
                    phone = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_faculty", x => x.id);
                    table.ForeignKey(
                        name: "fk_faculty_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_faculty_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "students",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    college_prn = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    university_prn = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    roll_no = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    full_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    dob = table.Column<DateOnly>(type: "date", nullable: false),
                    gender = table.Column<string>(type: "character varying(12)", maxLength: 12, nullable: false),
                    blood_group = table.Column<string>(type: "character varying(6)", maxLength: 6, nullable: true),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    batch = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: false),
                    admission_year = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: false),
                    enrolled_on = table.Column<DateOnly>(type: "date", nullable: false),
                    phone = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    address = table.Column<string>(type: "text", nullable: true),
                    city = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    guardian_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    guardian_relation = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    parent_phone = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    abc_apaar_id_encrypted = table.Column<string>(type: "text", nullable: true),
                    funding_type = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                    status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_students", x => x.id);
                    table.ForeignKey(
                        name: "fk_students_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_students_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_students_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "subjects",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    short_name = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    programme_code = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    year = table.Column<string>(type: "character varying(5)", maxLength: 5, nullable: false),
                    semester = table.Column<short>(type: "smallint", nullable: false),
                    credits = table.Column<decimal>(type: "numeric(4,1)", precision: 4, scale: 1, nullable: false),
                    subject_type = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    nep_category = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    theory_hrs_per_week = table.Column<short>(type: "smallint", nullable: false),
                    practical_hrs_per_week = table.Column<short>(type: "smallint", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_subjects", x => x.id);
                    table.ForeignKey(
                        name: "fk_subjects_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "student_enrolments",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_id = table.Column<Guid>(type: "uuid", nullable: false),
                    session_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    batch = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: false),
                    roll_no = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_student_enrolments", x => x.id);
                    table.ForeignKey(
                        name: "fk_student_enrolments_academic_sessions_session_id",
                        column: x => x.session_id,
                        principalTable: "academic_sessions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_student_enrolments_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_student_enrolments_students_student_id",
                        column: x => x.student_id,
                        principalTable: "students",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "subject_allocations",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    session_id = table.Column<Guid>(type: "uuid", nullable: false),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    batch = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: true),
                    theory_faculty_id = table.Column<Guid>(type: "uuid", nullable: true),
                    lab_faculty_id = table.Column<Guid>(type: "uuid", nullable: true),
                    weekly_hrs = table.Column<short>(type: "smallint", nullable: false),
                    override_note = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_subject_allocations", x => x.id);
                    table.ForeignKey(
                        name: "fk_subject_allocations_academic_sessions_session_id",
                        column: x => x.session_id,
                        principalTable: "academic_sessions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_subject_allocations_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_subject_allocations_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_subject_allocations_faculty_lab_faculty_id",
                        column: x => x.lab_faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_subject_allocations_faculty_theory_faculty_id",
                        column: x => x.theory_faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_subject_allocations_subjects_subject_id",
                        column: x => x.subject_id,
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_faculty_department_id",
                table: "faculty",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_faculty_employee_id",
                table: "faculty",
                column: "employee_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_faculty_user_id",
                table: "faculty",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_student_enrolments_cohort_id",
                table: "student_enrolments",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "ix_student_enrolments_session_id",
                table: "student_enrolments",
                column: "session_id");

            migrationBuilder.CreateIndex(
                name: "ix_student_enrolments_student_id_session_id",
                table: "student_enrolments",
                columns: new[] { "student_id", "session_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_students_cohort_id",
                table: "students",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "ix_students_college_prn",
                table: "students",
                column: "college_prn",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_students_department_id_cohort_id_batch",
                table: "students",
                columns: new[] { "department_id", "cohort_id", "batch" });

            migrationBuilder.CreateIndex(
                name: "ix_students_user_id",
                table: "students",
                column: "user_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_subject_allocations_cohort_id",
                table: "subject_allocations",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "ix_subject_allocations_department_id",
                table: "subject_allocations",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_subject_allocations_lab_faculty_id",
                table: "subject_allocations",
                column: "lab_faculty_id");

            migrationBuilder.CreateIndex(
                name: "ix_subject_allocations_session_id_subject_id_cohort_id_batch",
                table: "subject_allocations",
                columns: new[] { "session_id", "subject_id", "cohort_id", "batch" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_subject_allocations_subject_id",
                table: "subject_allocations",
                column: "subject_id");

            migrationBuilder.CreateIndex(
                name: "ix_subject_allocations_theory_faculty_id",
                table: "subject_allocations",
                column: "theory_faculty_id");

            migrationBuilder.CreateIndex(
                name: "ix_subjects_department_id_code",
                table: "subjects",
                columns: new[] { "department_id", "code" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "student_enrolments");

            migrationBuilder.DropTable(
                name: "subject_allocations");

            migrationBuilder.DropTable(
                name: "students");

            migrationBuilder.DropTable(
                name: "faculty");

            migrationBuilder.DropTable(
                name: "subjects");
        }
    }
}
