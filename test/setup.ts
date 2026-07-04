import * as path from 'path';

export default async function setup() {
  try {
    require('dotenv').config({ path: path.join(__dirname, '../.env') });
  } catch {}
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required for tests');
  }
  console.log('Using Neon database for tests');
}