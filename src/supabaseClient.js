import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zgjybymetsutyaxuzegb.supabase.co';
const supabaseAnonKey = 'sb_publishable_lecal_-E6Ik9n3cltRp1ow_IjDWzR9G';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);