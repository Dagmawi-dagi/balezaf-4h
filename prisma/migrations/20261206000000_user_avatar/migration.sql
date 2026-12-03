-- Add an optional profile picture to admin/editor accounts.
ALTER TABLE "users" ADD COLUMN "avatar" TEXT;
