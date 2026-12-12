import postgres from 'postgres';

let client;

// Connects to Supabase Postgres through its connection pooler (transaction mode, port 6543).
export function database(url) {
  if (!url) throw new Error('Set DATABASE_URL to your Supabase connection string.');
  client ??= postgres(url, { prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10, ssl: 'require' });
  return { query: (text, params = []) => client.unsafe(text, params) };
}
