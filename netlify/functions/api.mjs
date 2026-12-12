import { createApi } from '../../server/api.js';
import { database } from '../../server/db.js';
import content from '../../server/content.js';

let handler;

export default async request => {
  handler ??= createApi({ db: database(process.env.DATABASE_URL), env: process.env, content });
  return handler(request);
};

export const config = { path: ['/api/*', '/guide.html', '/resources/*'] };
