/**
 * Seed script: Creates the first admin user in Supabase.
 *
 * Usage:
 *   npx tsx scripts/seed-admin.ts
 *
 * Requirements:
 *   - NEXT_PUBLIC_SUPABASE_URL in .env.local
 *   - SUPABASE_SERVICE_ROLE_KEY in .env.local
 *   - ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD in .env.local (or defaults)
 *
 * Idempotent: skips if admin user already exists.
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const ADMIN_EMAIL = process.env.ADMIN_SEED_EMAIL || 'admin@lotopetsplay.com';
const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD || 'AdminS3cur3!';

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error(
    'Missing required env vars: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY',
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function seedAdmin() {
  console.log('Seeding admin user...');
  console.log(`  Email: ${ADMIN_EMAIL}`);

  // 1. Check if user already exists
  const { data: existingUsers, error: listError } =
    await supabase.auth.admin.listUsers();

  if (listError) {
    console.error('Failed to list users:', listError.message);
    process.exit(1);
  }

  const existingAdmin = existingUsers.users.find(
    (u) => u.email === ADMIN_EMAIL,
  );

  if (existingAdmin) {
    console.log('Admin user already exists. Checking role...');

    // Ensure profile has admin role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', existingAdmin.id)
      .single();

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('Failed to query profile:', profileError.message);
    }

    if (profile?.role === 'admin') {
      console.log('Admin role already set. Nothing to do.');
      return;
    }

    // Update role to admin
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', existingAdmin.id);

    if (updateError) {
      console.error('Failed to update role:', updateError.message);
      process.exit(1);
    }

    console.log('Admin role updated successfully.');
    return;
  }

  // 2. Create the admin user via Admin API
  const { data: authData, error: createError } =
    await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: {
        first_name: 'Admin',
        last_name: 'LotoPetsPlay',
        role: 'admin',
      },
    });

  if (createError) {
    console.error('Failed to create admin user:', createError.message);
    process.exit(1);
  }

  const userId = authData.user.id;
  console.log(`  Created user: ${userId}`);

  // 3. Ensure profile exists with admin role
  // First check if profile was auto-created
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', userId)
    .single();

  if (existingProfile) {
    // Update existing profile
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', userId);

    if (updateError) {
      console.error('Failed to update profile role:', updateError.message);
    } else {
      console.log('  Profile role set to "admin".');
    }
  } else {
    // Create profile manually
    const { error: insertError } = await supabase.from('profiles').insert({
      id: userId,
      role: 'admin',
      balance: 0,
      balance_ves: 0,
    });

    if (insertError) {
      console.error('Failed to create profile:', insertError.message);
      process.exit(1);
    }

    console.log('  Profile created with role "admin".');
  }

  console.log('');
  console.log('✅ Admin user seeded successfully!');
  console.log('');
  console.log('⚠️  IMPORTANT: Change the default password after first login!');
  console.log('');
  console.log('Next steps:');
  console.log('  1. Run supabase link if not linked to remote project');
  console.log('  2. Run supabase db push to apply migrations');
  console.log('  3. Login at /admin/login with the credentials above');
  console.log('  4. Set up TOTP MFA on first login');
}

seedAdmin();
