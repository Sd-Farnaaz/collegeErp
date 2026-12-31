using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MacaErp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddClassSwapRequests : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "class_swap_requests",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    department_id = table.Column<Guid>(type: "uuid", nullable: false),
                    from_slot_id = table.Column<Guid>(type: "uuid", nullable: false),
                    to_slot_id = table.Column<Guid>(type: "uuid", nullable: true),
                    requested_by_faculty_id = table.Column<Guid>(type: "uuid", nullable: false),
                    target_faculty_id = table.Column<Guid>(type: "uuid", nullable: false),
                    swap_date = table.Column<DateOnly>(type: "date", nullable: false),
                    reason = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: false),
                    target_status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    hod_status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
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
                    table.PrimaryKey("pk_class_swap_requests", x => x.id);
                    table.ForeignKey(
                        name: "fk_class_swap_requests_departments_department_id",
                        column: x => x.department_id,
                        principalTable: "departments",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_class_swap_requests_faculty_requested_by_faculty_id",
                        column: x => x.requested_by_faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_class_swap_requests_faculty_target_faculty_id",
                        column: x => x.target_faculty_id,
                        principalTable: "faculty",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_class_swap_requests_timetable_slots_from_slot_id",
                        column: x => x.from_slot_id,
                        principalTable: "timetable_slots",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_class_swap_requests_timetable_slots_to_slot_id",
                        column: x => x.to_slot_id,
                        principalTable: "timetable_slots",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "ix_class_swap_requests_department_id_swap_date_hod_status",
                table: "class_swap_requests",
                columns: new[] { "department_id", "swap_date", "hod_status" });

            migrationBuilder.CreateIndex(
                name: "ix_class_swap_requests_from_slot_id",
                table: "class_swap_requests",
                column: "from_slot_id");

            migrationBuilder.CreateIndex(
                name: "ix_class_swap_requests_requested_by_faculty_id",
                table: "class_swap_requests",
                column: "requested_by_faculty_id");

            migrationBuilder.CreateIndex(
                name: "ix_class_swap_requests_target_faculty_id",
                table: "class_swap_requests",
                column: "target_faculty_id");

            migrationBuilder.CreateIndex(
                name: "ix_class_swap_requests_to_slot_id",
                table: "class_swap_requests",
                column: "to_slot_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "class_swap_requests");
        }
    }
}
