import { defineConfig, loadEnv } from 'vite';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';

// In development, /api requests run the same handler as the Netlify function.
// Without DATABASE_URL, a local Postgres (PGlite) stored in .local-data/ is created and seeded with a demo school.
function localApi() {
  return {
    name: 'higher-path-local-api',
    async configureServer(server) {
      const env = { SESSION_SECRET: 'local-development-secret-change-me-0000', ...loadEnv('development', process.cwd(), '') };
      const { createApi } = await server.ssrLoadModule('/server/api.js');
      const { default: content } = await server.ssrLoadModule('/server/content.js');
      let db;
      if (env.DATABASE_URL) {
        db = (await server.ssrLoadModule('/server/db.js')).database(env.DATABASE_URL);
      } else {
        const { PGlite } = await import('@electric-sql/pglite');
        const { hashAccessCode } = await server.ssrLoadModule('/server/session.js');
        // Data is kept in .local-data/ so it survives restarts. Delete that folder (npm run reset) to start fresh.
        const pg = new PGlite(env.LOCAL_DATA_DIR || './.local-data');
        await pg.exec(await readFile('supabase/schema.sql', 'utf8'));
        await pg.query(`insert into schools (slug, name, access_hash) values ($1, $2, $3) on conflict (slug) do nothing`,
          ['greenwood', 'Greenwood International School', await hashAccessCode('greenwood-demo')]);
        const { seedDemo } = await server.ssrLoadModule('/server/discover.js');
        await seedDemo(db = { query: async (text, params) => (await pg.query(text, params)).rows });
        env.ADMIN_PASSWORD ||= 'local-admin-password';
        server.httpServer?.once('listening', () => setTimeout(() => {
          const port = server.config.server.port;
          console.log(`\n  Higher Path local preview (mock OTP, local data in .local-data/)\n` +
            `  Career app (direct): http://localhost:${port}/\n` +
            `  Student page:      http://localhost:${port}/s/greenwood   class codes GRN08A, GRN10A, GRN12A\n` +
            `  Study abroad form: http://localhost:${port}/s/greenwood/abroad\n` +
            `  School staff:      http://localhost:${port}/school   principal / greenwood-demo, teacher-demo / teacher-demo-code, counsellor-demo / counsellor-demo-code\n` +
            `  Free tools:        http://localhost:${port}/s/greenwood/tools\n` +
            `  School dashboard:  http://localhost:${port}/dashboard   school code greenwood, access code greenwood-demo\n` +
            `  Admin:             http://localhost:${port}/admin       password ${env.ADMIN_PASSWORD}\n`);
        }, 100));
      }
      const handle = createApi({ db, env, content });
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/') && !req.url.startsWith('/guide.html') && !req.url.startsWith('/resources/')) return next();
        const url = `http://${req.headers.host}${req.url}`;
        const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Readable.toWeb(req);
        const response = await handle(new Request(url, { method: req.method, headers: req.headers, body, duplex: 'half' }));
        res.statusCode = response.status;
        response.headers.forEach((value, key) => { if (key !== 'set-cookie') res.setHeader(key, value); });
        // getSetCookie is missing on Node 18; the API sets at most one cookie per response.
        const cookies = response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')].filter(Boolean);
        if (cookies.length) res.setHeader('Set-Cookie', cookies);
        res.end(Buffer.from(await response.arrayBuffer()));
      });
    }
  };
}

export default defineConfig({
  plugins: [localApi()],
  server: { port: 4173 },
  preview: { port: 4173 },
  build: { target: 'es2020' }
});
