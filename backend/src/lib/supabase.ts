import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || '';
// In the backend, we can use the service role key to bypass RLS if needed,
// but for standard operations, the anon key could also be used depending on your security setup.
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn('Warning: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in backend .env');
}

export const supabase = createClient(supabaseUrl, supabaseServiceKey);
