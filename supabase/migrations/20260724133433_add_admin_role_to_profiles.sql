-- Migration: Add admin role to profiles table
-- Purpose: Enable role-based access control for admin panel
-- Date: 2026-07-24

-- Add role column with default 'user'
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';

-- Add check constraint to ensure only valid roles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'valid_profile_role'
  ) THEN
    ALTER TABLE profiles
      ADD CONSTRAINT valid_profile_role CHECK (role IN ('admin', 'user'));
  END IF;
END $$;

-- Create index for faster role-based queries (used by middleware)
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles (role);
