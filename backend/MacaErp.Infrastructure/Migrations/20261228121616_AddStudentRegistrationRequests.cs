using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MacaErp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddStudentRegistrationRequests : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "student_registration_requests",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    full_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    email = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    password_hash = table.Column<string>(type: "text", nullable: false),
                    phone = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    college_prn = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    university_prn = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    roll_no = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    dob = table.Column<DateOnly>(type: "date", nullable: false),
                    gender = table.Column<string>(type: "character varying(12)", maxLength: 12, nullable: false),
                    batch = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: false),
                    admission_year = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    guardian_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    guardian_relation = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    parent_phone = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    id_card_photo_data_url = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    hod_remarks = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                    reviewed_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_student_registration_requests", x => x.id);
                    table.ForeignKey(
                        name: "fk_student_registration_requests_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_student_registration_requests_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_student_registration_requests_cohort_id",
                table: "student_registration_requests",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "ix_student_registration_requests_college_prn",
                table: "student_registration_requests",
                column: "college_prn");

            migrationBuilder.CreateIndex(
                name: "ix_student_registration_requests_department_id_status_created_",
                table: "student_registration_requests",
                columns: new[] { "department_id", "status", "created_at" });

            migrationBuilder.CreateIndex(
                name: "ix_student_registration_requests_email",
                table: "student_registration_requests",
                column: "email");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "student_registration_requests");
        }
    }
}
