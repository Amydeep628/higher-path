import { sendDueReminders } from '../../server/reminders.js';
import { database } from '../../server/db.js';

// Netlify scheduled function: sends due browser reminders every 15 minutes.
export default async () => {
  if (!process.env.DATABASE_URL) return;
  const sent = await sendDueReminders(database(process.env.DATABASE_URL), process.env);
  console.log(`Sent ${sent} reminders`);
};

export const config = { schedule: '*/15 * * * *' };
