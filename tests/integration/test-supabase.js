const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

if (fs.existsSync('.env.local')) {
  const lines = fs.readFileSync('.env.local', 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).trim();
        if (!process.env[k]) process.env[k] = v;
      }
    }
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function testSupabase() {
  console.log('Testing Supabase connection...');
  console.log('URL:', url);
  console.log('Anon key configured:', !!anonKey, 'prefix:', anonKey?.slice(0, 15));
  console.log('Service role key configured:', !!serviceKey, 'prefix:', serviceKey?.slice(0, 15));

  try {
    const client = createClient(url, anonKey);
    const { data: authData, error: authError } = await client.auth.getSession();
    console.log('Anon Auth Client Status:', authError ? `Error: ${authError.message}` : 'OK (Connected)');

    const adminClient = createClient(url, serviceKey);
    const { data: userData, error: userError } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1 });
    console.log('Service Role Admin Status:', userError ? `Error: ${userError.message}` : `OK (Connected, users count: ${userData?.users?.length ?? 0})`);
  } catch (err) {
    console.error('Supabase test error:', err.message);
  }
}

testSupabase();

