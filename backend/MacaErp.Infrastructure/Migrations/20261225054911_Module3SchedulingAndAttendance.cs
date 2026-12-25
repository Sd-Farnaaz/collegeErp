using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MacaErp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Module3SchedulingAndAttendance : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "dept_settings",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    attendance_threshold_pct = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    critical_band_pct = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    dl_cap_enabled = table.Column<bool>(type: "boolean", nullable: false),
                    dl_cap_pct = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    lock_window_hrs = table.Column<int>(type: "integer", nullable: false),
                    allow_undertaking = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_dept_settings", x => x.id);
                    table.ForeignKey(
                        name: "fk_dept_settings_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "timetable_slots",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    session_id = table.Column<Guid>(type: "uuid", nullable: false),
                    allocation_id = table.Column<Guid>(type: "uuid", nullable: false),
                    day_of_week = table.Column<short>(type: "smallint", nullable: false),
                    start_time = table.Column<TimeOnly>(type: "time without time zone", nullable: false),
                    end_time = table.Column<TimeOnly>(type: "time without time zone", nullable: false),
                    room_code = table.Column<string>(type: "character varying(25)", maxLength: 25, nullable: false),
                    session_type = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    batch = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: true),
                    effective_from = table.Column<DateOnly>(type: "date", nullable: false),
                    effective_to = table.Column<DateOnly>(type: "date", nullable: false),
                    status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    substitute_faculty_id = table.Column<Guid>(type: "uuid", nullable: true),
                    online_url = table.Column<string>(type: "text", nullable: true),
                    reschedule_note = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_timetable_slots", x => x.id);
                    table.ForeignKey(
                        name: "fk_timetable_slots_academic_sessions_session_id",
                        column: x => x.session_id,
                        principalTable: "academic_sessions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_timetable_slots_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_timetable_slots_faculty_substitute_faculty_id",
                        column: x => x.substitute_faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_timetable_slots_subject_allocations_allocation_id",
                        column: x => x.allocation_id,
                        principalTable: "subject_allocations",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "attendance_sessions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    academic_session_id = table.Column<Guid>(type: "uuid", nullable: false),
                    slot_id = table.Column<Guid>(type: "uuid", nullable: false),
                    session_date = table.Column<DateOnly>(type: "date", nullable: false),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    faculty_id = table.Column<Guid>(type: "uuid", nullable: false),
                    batch = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: true),
                    session_type = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    source = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    unit_no = table.Column<short>(type: "smallint", nullable: true),
                    topic_covered = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    marked_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    is_locked = table.Column<bool>(type: "boolean", nullable: false),
                    locked_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_attendance_sessions", x => x.id);
                    table.ForeignKey(
                        name: "fk_attendance_sessions_academic_sessions_academic_session_id",
                        column: x => x.academic_session_id,
                        principalTable: "academic_sessions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_attendance_sessions_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_attendance_sessions_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_attendance_sessions_faculty_faculty_id",
                        column: x => x.faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_attendance_sessions_subjects_subject_id",
                        column: x => x.subject_id,
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_attendance_sessions_timetable_slots_slot_id",
                        column: x => x.slot_id,
                        principalTable: "timetable_slots",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "attendance_edit_requests",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    attendance_session_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_id = table.Column<Guid>(type: "uuid", nullable: false),
                    requested_by_user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    old_status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    new_status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    reason = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    hod_remarks = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    reviewed_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_attendance_edit_requests", x => x.id);
                    table.ForeignKey(
                        name: "fk_attendance_edit_requests_attendance_sessions_attendance_ses",
                        column: x => x.attendance_session_id,
                        principalTable: "attendance_sessions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_attendance_edit_requests_students_student_id",
                        column: x => x.student_id,
                        principalTable: "students",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "attendance_entries",
                columns: table => new
                {
                    session_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_id = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    linked_app_id = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_reason = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_attendance_entries", x => new { x.session_id, x.student_id });
                    table.ForeignKey(
                        name: "fk_attendance_entries_attendance_sessions_session_id",
                        column: x => x.session_id,
                        principalTable: "attendance_sessions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_attendance_entries_students_student_id",
                        column: x => x.student_id,
                        principalTable: "students",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_attendance_edit_requests_attendance_session_id",
                table: "attendance_edit_requests",
                column: "attendance_session_id");

            migrationBuilder.CreateIndex(
                name: "ix_attendance_edit_requests_student_id",
                table: "attendance_edit_requests",
                column: "student_id");

            migrationBuilder.CreateIndex(
                name: "ix_attendance_entries_student_id_session_id",
                table: "attendance_entries",
                columns: new[] { "student_id", "session_id" });

            migrationBuilder.CreateIndex(
                name: "ix_attendance_sessions_academic_session_id",
                table: "attendance_sessions",
                column: "academic_session_id");

            migrationBuilder.CreateIndex(
                name: "ix_attendance_sessions_cohort_id_subject_id_session_date",
                table: "attendance_sessions",
                columns: new[] { "cohort_id", "subject_id", "session_date" });

            migrationBuilder.CreateIndex(
                name: "ix_attendance_sessions_department_id",
                table: "attendance_sessions",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_attendance_sessions_faculty_id",
                table: "attendance_sessions",
                column: "faculty_id");

            migrationBuilder.CreateIndex(
                name: "ix_attendance_sessions_slot_id_session_date",
                table: "attendance_sessions",
                columns: new[] { "slot_id", "session_date" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_attendance_sessions_subject_id",
                table: "attendance_sessions",
                column: "subject_id");

            migrationBuilder.CreateIndex(
                name: "ix_dept_settings_department_id",
                table: "dept_settings",
                column: "department_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_timetable_slots_allocation_id",
                table: "timetable_slots",
                column: "allocation_id");

            migrationBuilder.CreateIndex(
                name: "ix_timetable_slots_department_id",
                table: "timetable_slots",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_timetable_slots_session_id_day_of_week_room_code",
                table: "timetable_slots",
                columns: new[] { "session_id", "day_of_week", "room_code" });

            migrationBuilder.CreateIndex(
                name: "ix_timetable_slots_substitute_faculty_id",
                table: "timetable_slots",
                column: "substitute_faculty_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "attendance_edit_requests");

            migrationBuilder.DropTable(
                name: "attendance_entries");

            migrationBuilder.DropTable(
                name: "dept_settings");

            migrationBuilder.DropTable(
                name: "attendance_sessions");

            migrationBuilder.DropTable(
                name: "timetable_slots");
        }
    }
}
