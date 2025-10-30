// src/routes/settings/+page.server.ts

import { db } from '$lib/server/database';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
  // We ONLY read from the database here. No more "back-fill".
  const dorItems = db
    .prepare('SELECT * FROM DoR_Template WHERE roadmapId = 1 ORDER BY sortOrder, id')
    .all();
  return { dorItems };
};

// src/routes/settings/+page.server.ts

// ... (keep the 'load' function as-is) ...

export const actions: Actions = {
  add: async ({ request }) => {
    const data = await request.formData();
    const itemText = data.get('itemText') as string;

    if (!itemText) {
      return fail(400, { message: 'Item text cannot be empty' });
    }

    try {
      // *** THIS IS THE NEW LOGIC ***
      // 1. Get the current highest sortOrder
      const maxSort = (db
        .prepare('SELECT MAX(sortOrder) as max FROM DoR_Template WHERE roadmapId = 1')
        .get() as { max: number | null })?.max || 0;

      // 2. Insert the new item with a sortOrder of max + 1
      db.prepare('INSERT INTO DoR_Template (roadmapId, itemText, sortOrder) VALUES (?, ?, ?)')
        .run(1, itemText, maxSort + 1);
      
      db.pragma('wal_checkpoint(TRUNCATE)');
      return { success: true };
    } catch (err) {
      return fail(500, { message: 'Error adding item to database' });
    }
  },

  edit: async ({ request }) => {
    const data = await request.formData();
    const id = data.get('id') as string;
    const itemText = data.get('itemText') as string;

    if (!id || !itemText) {
      return fail(400, { message: 'Invalid data' });
    }

    try {
      db.prepare('UPDATE DoR_Template SET itemText = ? WHERE id = ?')
        .run(itemText, id);
      
      db.pragma('wal_checkpoint(TRUNCATE)'); // <-- ADD THIS
      return { success: true };
    } catch (err) {
      return fail(500, { message: 'Error updating item' });
    }
  },

  delete: async ({ request }) => {
    const data = await request.formData();
    const id = data.get('id') as string;

    if (!id) {
      return fail(400, { message: 'Invalid item ID' });
    }

    try {
      db.prepare('DELETE FROM DoR_Template WHERE id = ?').run(id);
      
      db.pragma('wal_checkpoint(TRUNCATE)'); // <-- ADD THIS
      return { success: true };
    } catch (err) {
      return fail(500, { message: 'Error deleting item from database' });
    }
  },

  moveUp: async ({ request }) => {
    const data = await request.formData();
    const id = data.get('id') as string;
    
    const itemA = db.prepare('SELECT id, sortOrder FROM DoR_Template WHERE id = ?').get(id) as { id: number, sortOrder: number };
    const itemB = db.prepare(`
      SELECT id, sortOrder FROM DoR_Template 
      WHERE roadmapId = 1 AND sortOrder < ? 
      ORDER BY sortOrder DESC LIMIT 1
    `).get(itemA.sortOrder) as { id: number, sortOrder: number };

    if (itemB) {
      db.transaction(() => {
        db.prepare('UPDATE DoR_Template SET sortOrder = ? WHERE id = ?').run(itemB.sortOrder, itemA.id);
        db.prepare('UPDATE DoR_Template SET sortOrder = ? WHERE id = ?').run(itemA.sortOrder, itemB.id);
      })();
      
      db.pragma('wal_checkpoint(TRUNCATE)'); // <-- ADD THIS
    }
    return { success: true };
  },

  moveDown: async ({ request }) => {
    const data = await request.formData();
    const id = data.get('id') as string;
    
    const itemA = db.prepare('SELECT id, sortOrder FROM DoR_Template WHERE id = ?').get(id) as { id: number, sortOrder: number };
    const itemB = db.prepare(`
      SELECT id, sortOrder FROM DoR_Template 
      WHERE roadmapId = 1 AND sortOrder > ? 
      ORDER BY sortOrder ASC LIMIT 1
    `).get(itemA.sortOrder) as { id: number, sortOrder: number };

    if (itemB) {
      db.transaction(() => {
        db.prepare('UPDATE DoR_Template SET sortOrder = ? WHERE id = ?').run(itemB.sortOrder, itemA.id);
        db.prepare('UPDATE DoR_Template SET sortOrder = ? WHERE id = ?').run(itemA.sortOrder, itemB.id);
      })();
      
      db.pragma('wal_checkpoint(TRUNCATE)'); // <-- ADD THIS
    }
    return { success: true };
  }
};