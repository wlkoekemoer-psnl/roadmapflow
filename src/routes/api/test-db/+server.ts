// src/routes/api/test-db/+server.ts

import { db } from '$lib/server/database';
import { json } from '@sveltejs/kit';

export async function GET() {
  try {
    // Let's try to get all items from the Item table
    const items = db.prepare('SELECT * FROM Item').all();

    // Return what we find
    return json({
      message: 'Querying the Item table...',
      itemCount: items.length,
      items: items
    });
  } catch (error: any) {
    // Return an error if something went wrong
    return json({ error: error.message }, { status: 500 });
  }
}