-- CreateTable
CREATE TABLE "system_settings" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- Redefine plans only; keep all unrelated tables byte-for-byte untouched.
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_plans" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "task_type" TEXT NOT NULL DEFAULT 'personal',
    "user_id" INTEGER,
    "channel" TEXT,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "list_name" TEXT NOT NULL DEFAULT '日程计划',
    "due_date" DATETIME,
    "priority" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "start_date" DATETIME,
    "end_date" DATETIME,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "tag" TEXT,
    "tag_icon" TEXT,
    "created_by" TEXT,
    "completed_by" TEXT,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
INSERT INTO "new_plans" ("content", "created_at", "end_date", "id", "priority", "progress", "start_date", "status", "tag", "tag_icon", "title", "updated_at")
SELECT "content", "created_at", "end_date", "id", "priority", "progress", "start_date", "status", "tag", "tag_icon", "title", "updated_at" FROM "plans";
DROP TABLE "plans";
ALTER TABLE "new_plans" RENAME TO "plans";

-- Existing personal plans belong to the first admin. Their old end date was
-- inclusive and date-only, so move it to the next day for the minute-level Gantt.
UPDATE "plans"
SET "user_id" = (SELECT "id" FROM "users" WHERE "role" = 'admin' ORDER BY "id" LIMIT 1),
    "created_by" = (SELECT "username" FROM "users" WHERE "role" = 'admin' ORDER BY "id" LIMIT 1)
WHERE "task_type" = 'personal' AND "user_id" IS NULL;
UPDATE "plans" SET "end_date" = "end_date" + 86400000 WHERE "end_date" IS NOT NULL;
UPDATE "plans" SET "completed_at" = "updated_at" WHERE "status" = 'completed' AND "completed_at" IS NULL;

CREATE INDEX "plans_task_type_user_id_idx" ON "plans"("task_type", "user_id");
CREATE INDEX "plans_task_type_channel_idx" ON "plans"("task_type", "channel");
CREATE INDEX "plans_start_date_idx" ON "plans"("start_date");
CREATE INDEX "plans_end_date_idx" ON "plans"("end_date");
CREATE INDEX "plans_due_date_idx" ON "plans"("due_date");
CREATE INDEX "plans_priority_idx" ON "plans"("priority");
CREATE INDEX "plans_status_idx" ON "plans"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
