import { defineConfig, loadEnv } from 'vite';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';

// In development, /api requests run the same handler as the Netlify function.
// Without DATABASE_URL, an in-memory Postgres (PGlite) is created and seeded with a demo school.
function localApi() {
  return {
    name: 'higher-path-local-api',
    async configureServer(server) {
      const env = { DEMO_MODE: 'true', SESSION_SECRET: 'local-development-secret-change-me-0000', ...loadEnv('development', process.cwd(), '') };
      const { createApi } = await server.ssrLoadModule('/server/api.js');
      const { default: content } = await server.ssrLoadModule('/server/content.js');
      let db;
      if (env.DATABASE_URL) {
        db = (await server.ssrLoadModule('/server/db.js')).database(env.DATABASE_URL);
      } else {
        const { PGlite } = await import('@electric-sql/pglite');
        const { hashAccessCode } = await server.ssrLoadModule('/server/session.js');
        const pg = new PGlite();
        await pg.exec(await readFile('supabase/schema.sql', 'utf8'));
        await pg.query('insert into schools (slug, name, access_hash) values ($1, $2, $3)', ['greenwood', 'Greenwood International School', await hashAccessCode('greenwood-demo')]);
        db = { query: async (text, params) => (await pg.query(text, params)).rows };
        env.ADMIN_PASSWORD ||= 'local-admin-password';
        console.log('Local demo: student page /s/greenwood, dashboard access code greenwood-demo, admin password local-admin-password');
      }
      const handle = createApi({ db, env, content });
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/') && !req.url.startsWith('/guide.html')) return next();
        const url = `http://${req.headers.host}${req.url}`;
        const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Readable.toWeb(req);
        const response = await handle(new Request(url, { method: req.method, headers: req.headers, body, duplex: 'half' }));
        res.statusCode = response.status;
        response.headers.forEach((value, key) => { if (key !== 'set-cookie') res.setHeader(key, value); });
        const cookies = response.headers.getSetCookie();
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
