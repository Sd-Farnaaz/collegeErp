using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MacaErp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Module5And6AssessmentsOpsGovernance : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "fyp_groups",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    domain = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    @abstract = table.Column<string>(name: "abstract", type: "text", nullable: false),
                    member_prns_json = table.Column<string>(type: "jsonb", nullable: false),
                    guide_faculty_id = table.Column<Guid>(type: "uuid", nullable: true),
                    similarity_score = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    similar_to_title = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<string>(type: "character varying(25)", maxLength: 25, nullable: false),
                    hod_remarks = table.Column<string>(type: "text", nullable: true),
                    viva_date = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    viva_room = table.Column<string>(type: "text", nullable: true),
                    viva_marks = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_fyp_groups", x => x.id);
                    table.ForeignKey(
                        name: "fk_fyp_groups_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_fyp_groups_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_fyp_groups_faculty_guide_faculty_id",
                        column: x => x.guide_faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "lab_pcs",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    lab_code = table.Column<string>(type: "character varying(25)", maxLength: 25, nullable: false),
                    seat_no = table.Column<short>(type: "smallint", nullable: false),
                    label = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    fault_summary = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    reported_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    reported_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    resolved_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    resolved_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    resolution_note = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lab_pcs", x => x.id);
                    table.ForeignKey(
                        name: "fk_lab_pcs_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "lle_assessments",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    subject_id = table.Column<Guid>(type: "uuid", nullable: false),
                    cohort_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                    instructions = table.Column<string>(type: "text", nullable: false),
                    duration_minutes = table.Column<int>(type: "integer", nullable: false),
                    max_marks = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                    is_published = table.Column<bool>(type: "boolean", nullable: false),
                    results_published = table.Column<bool>(type: "boolean", nullable: false),
                    created_by_faculty_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lle_assessments", x => x.id);
                    table.ForeignKey(
                        name: "fk_lle_assessments_cohorts_cohort_id",
                        column: x => x.cohort_id,
                        principalTable: "cohorts",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_lle_assessments_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_lle_assessments_subjects_subject_id",
                        column: x => x.subject_id,
                        principalTable: "subjects",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ojt_records",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    role_title = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    mentor_name = table.Column<string>(type: "text", nullable: true),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: true),
                    stipend_inr = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    certificate_url = table.Column<string>(type: "text", nullable: true),
                    remarks = table.Column<string>(type: "text", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_ojt_records", x => x.id);
                    table.ForeignKey(
                        name: "fk_ojt_records_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_ojt_records_students_student_id",
                        column: x => x.student_id,
                        principalTable: "students",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "password_reset_otps",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    otp_hash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    expires_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    used_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    attempts = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_password_reset_otps", x => x.id);
                    table.ForeignKey(
                        name: "fk_password_reset_otps_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "staff_leave_requests",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    faculty_id = table.Column<Guid>(type: "uuid", nullable: false),
                    leave_type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    from_date = table.Column<DateOnly>(type: "date", nullable: false),
                    to_date = table.Column<DateOnly>(type: "date", nullable: false),
                    reason = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                    proxy_faculty_id = table.Column<Guid>(type: "uuid", nullable: true),
                    target_slot_id = table.Column<Guid>(type: "uuid", nullable: true),
                    proxy_status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    proxy_note = table.Column<string>(type: "text", nullable: true),
                    hod_status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    hod_remarks = table.Column<string>(type: "text", nullable: true),
                    reviewed_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_staff_leave_requests", x => x.id);
                    table.ForeignKey(
                        name: "fk_staff_leave_requests_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_staff_leave_requests_faculty_faculty_id",
                        column: x => x.faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_staff_leave_requests_faculty_proxy_faculty_id",
                        column: x => x.proxy_faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_staff_leave_requests_timetable_slots_target_slot_id",
                        column: x => x.target_slot_id,
                        principalTable: "timetable_slots",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "student_applications",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_id = table.Column<Guid>(type: "uuid", nullable: false),
                    ref_id = table.Column<string>(type: "character varying(35)", maxLength: 35, nullable: false),
                    type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    subject = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    reason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    from_date = table.Column<DateOnly>(type: "date", nullable: true),
                    to_date = table.Column<DateOnly>(type: "date", nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    hod_remarks = table.Column<string>(type: "text", nullable: true),
                    reviewed_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_student_applications", x => x.id);
                    table.ForeignKey(
                        name: "fk_student_applications_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_student_applications_students_student_id",
                        column: x => x.student_id,
                        principalTable: "students",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "lle_attempts",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    assessment_id = table.Column<Guid>(type: "uuid", nullable: false),
                    student_id = table.Column<Guid>(type: "uuid", nullable: false),
                    started_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    submitted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    answers_json = table.Column<string>(type: "jsonb", nullable: false),
                    auto_score = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                    manual_score = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                    total_score = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                    tab_switch_count = table.Column<int>(type: "integer", nullable: false),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    feedback = table.Column<string>(type: "text", nullable: true),
                    graded_by_user_id = table.Column<Guid>(type: "uuid", nullable: true),
                    graded_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lle_attempts", x => x.id);
                    table.ForeignKey(
                        name: "fk_lle_attempts_lle_assessments_assessment_id",
                        column: x => x.assessment_id,
                        principalTable: "lle_assessments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_lle_attempts_students_student_id",
                        column: x => x.student_id,
                        principalTable: "students",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "lle_questions",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    assessment_id = table.Column<Guid>(type: "uuid", nullable: false),
                    order_no = table.Column<short>(type: "smallint", nullable: false),
                    type = table.Column<string>(type: "character varying(15)", maxLength: 15, nullable: false),
                    prompt = table.Column<string>(type: "text", nullable: false),
                    options_json = table.Column<string>(type: "jsonb", nullable: false),
                    correct_answer = table.Column<string>(type: "text", nullable: true),
                    marks = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_by = table.Column<Guid>(type: "uuid", nullable: true),
                    is_active = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_lle_questions", x => x.id);
                    table.ForeignKey(
                        name: "fk_lle_questions_lle_assessments_assessment_id",
                        column: x => x.assessment_id,
                        principalTable: "lle_assessments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_fyp_groups_cohort_id",
                table: "fyp_groups",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "ix_fyp_groups_department_id",
                table: "fyp_groups",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_fyp_groups_guide_faculty_id",
                table: "fyp_groups",
                column: "guide_faculty_id");

            migrationBuilder.CreateIndex(
                name: "ix_lab_pcs_department_id_lab_code_seat_no",
                table: "lab_pcs",
                columns: new[] { "department_id", "lab_code", "seat_no" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_lle_assessments_cohort_id",
                table: "lle_assessments",
                column: "cohort_id");

            migrationBuilder.CreateIndex(
                name: "ix_lle_assessments_department_id",
                table: "lle_assessments",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_lle_assessments_subject_id",
                table: "lle_assessments",
                column: "subject_id");

            migrationBuilder.CreateIndex(
                name: "ix_lle_attempts_assessment_id_student_id",
                table: "lle_attempts",
                columns: new[] { "assessment_id", "student_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_lle_attempts_student_id",
                table: "lle_attempts",
                column: "student_id");

            migrationBuilder.CreateIndex(
                name: "ix_lle_questions_assessment_id_order_no",
                table: "lle_questions",
                columns: new[] { "assessment_id", "order_no" });

            migrationBuilder.CreateIndex(
                name: "ix_ojt_records_department_id",
                table: "ojt_records",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_ojt_records_student_id",
                table: "ojt_records",
                column: "student_id");

            migrationBuilder.CreateIndex(
                name: "ix_password_reset_otps_user_id_expires_at",
                table: "password_reset_otps",
                columns: new[] { "user_id", "expires_at" });

            migrationBuilder.CreateIndex(
                name: "ix_staff_leave_requests_department_id",
                table: "staff_leave_requests",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_staff_leave_requests_faculty_id",
                table: "staff_leave_requests",
                column: "faculty_id");

            migrationBuilder.CreateIndex(
                name: "ix_staff_leave_requests_proxy_faculty_id",
                table: "staff_leave_requests",
                column: "proxy_faculty_id");

            migrationBuilder.CreateIndex(
                name: "ix_staff_leave_requests_target_slot_id",
                table: "staff_leave_requests",
                column: "target_slot_id");

            migrationBuilder.CreateIndex(
                name: "ix_student_applications_department_id",
                table: "student_applications",
                column: "department_id");

            migrationBuilder.CreateIndex(
                name: "ix_student_applications_ref_id",
                table: "student_applications",
                column: "ref_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_student_applications_student_id",
                table: "student_applications",
                column: "student_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "fyp_groups");

            migrationBuilder.DropTable(
                name: "lab_pcs");

            migrationBuilder.DropTable(
                name: "lle_attempts");

            migrationBuilder.DropTable(
                name: "lle_questions");

            migrationBuilder.DropTable(
                name: "ojt_records");

            migrationBuilder.DropTable(
                name: "password_reset_otps");

            migrationBuilder.DropTable(
                name: "staff_leave_requests");

            migrationBuilder.DropTable(
                name: "student_applications");

            migrationBuilder.DropTable(
                name: "lle_assessments");
        }
    }
}
