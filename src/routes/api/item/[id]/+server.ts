// src/routes/api/item/[id]/+server.ts

import { db } from '$lib/server/database';
import { json, error } from '@sveltejs/kit';

export async function GET({ params }) {
  try {
    const itemId = params.id;

    // 1. Get the main item
    const item = db.prepare('SELECT * FROM Item WHERE id = ?').get(itemId);
    if (!item) {
      throw error(404, 'Item not found');
    }

    // 2. Get the theme/bakkie name (if it has one)
    const theme = (item as { themeId: number }).themeId
      ? db.prepare('SELECT name FROM Theme WHERE id = ?').get((item as { themeId: number }).themeId)
      : null;

    // 3. Get its personal DoR checklist (joined with the template to get text)
const dorList = db.prepare(`
        SELECT 
          T.itemText, 
          T.id as templateId, -- *** THIS IS THE IMPORTANT ID ***
          S.isChecked, 
          S.id as statusId
        FROM DoR_Template T
        LEFT JOIN DoR_Status S ON T.id = S.templateId AND S.itemId = ?
        WHERE T.roadmapId = 1
        ORDER BY T.sortOrder, T.id
      `).all(itemId);
      
    // 4. Get its audit log
    const auditLog = db.prepare(`
        SELECT * FROM AuditLog 
        WHERE itemId = ? 
        ORDER BY timestamp DESC
      `).all(itemId);

    // 5. Return everything
    return json({
      item,
      theme: (theme as { name: string } | null)?.name || '',
      dorList,
      auditLog
    });

  } catch (err: any) {
    console.error(err);
    // Pass SvelteKit-thrown errors, or create a new one
    if (err.status) throw err;
    throw error(500, 'Failed to get item details');
  }
}