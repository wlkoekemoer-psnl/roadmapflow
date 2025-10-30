// src/routes/+page.server.ts

import { db } from '$lib/server/database';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

/**
 * LOAD
 * Fetch all items AND the DoR template list
 */
export const load: PageServerLoad = () => {
  // 1. UPDATED QUERY to get CORRECT DoR totals
  const items = db.prepare(`
    SELECT 
      Item.*, 
      Theme.name AS bakkieName,
      
      -- Get total from the master TEMPLATE, not the item's status list
      (SELECT COUNT(*) FROM DoR_Template WHERE DoR_Template.roadmapId = Item.roadmapId) AS dorTotal,
      
      -- Get checked count from the item's STATUS list
      (SELECT COUNT(*) FROM DoR_Status WHERE DoR_Status.itemId = Item.id AND DoR_Status.isChecked = 1) AS dorChecked
      
    FROM Item
    LEFT JOIN Theme ON Item.themeId = Theme.id
    WHERE Item.roadmapId = 1
  `).all();
  
  // 2. This query is correct and stays the same
  const dorTemplateItems = db
    .prepare('SELECT * FROM DoR_Template WHERE roadmapId = 1 ORDER BY sortOrder, id')
    .all();

  return {
    items: items,
    dorTemplateItems: dorTemplateItems
  };
};

/**
 * ACTIONS
 */
export const actions: Actions = {
  addItem: async ({ request }) => {
    const data = await request.formData();
    const title = data.get('title') as string;
    const bakkie = data.get('bakkie') as string;
    
    // *** NEW/UPDATED ***
    const capturePoint = data.get('capturePoint') as string; // Renamed from 'origin'
    const status = data.get('status') as string; // 'NOW', 'NEXT', or 'LATER'

    if (!title || !capturePoint || !status) {
      return fail(400, { message: 'Item, Capture Point, and Swimlane are required' });
    }

    // NOTE: Hard-coding roadmapId = 1 for now
    const roadmapId = 1;

    const tx = db.transaction(() => {
      // Step 1: Create the new Item
      const itemInfo = db.prepare(`
          INSERT INTO Item (roadmapId, title, status, origin) 
          VALUES (?, ?, ?, ?)
        `).run(roadmapId, title, status, capturePoint); // Use new variables
      
      const newItemId = itemInfo.lastInsertRowid;

      // Step 2: Get the Theme (Bakkie) if it was provided
      if (bakkie) {
        // ... (This 'if (bakkie)' block remains unchanged) ...
        let theme = db.prepare('SELECT id FROM Theme WHERE name = ? AND roadmapId = ?')
                      .get(bakkie, roadmapId);
        let themeId;
        
        if (!theme) {
          const themeInfo = db.prepare('INSERT INTO Theme (roadmapId, name) VALUES (?, ?)')
                            .run(roadmapId, bakkie);
          themeId = themeInfo.lastInsertRowid;
        } else {
          themeId = (theme as { id: number }).id;
        }
        
        db.prepare('UPDATE Item SET themeId = ? WHERE id = ?')
          .run(themeId, newItemId);
      }

      // Step 3: Get all DoR template items
      const dorTemplateItems = db.prepare('SELECT id FROM DoR_Template WHERE roadmapId = ?')
                               .all(roadmapId);

      // Step 4: Create the DoR_Status checklist for this new item
      const insertStatus = db.prepare('INSERT INTO DoR_Status (itemId, templateId, isChecked) VALUES (?, ?, 0)');
      for (const dorItem of dorTemplateItems) {
        insertStatus.run(newItemId, (dorItem as { id: number }).id);
      }
    });

    try {
      tx();
      return { success: true };
    } catch (err) {
      console.error(err);
      return fail(500, { message: 'Database transaction failed' });
    }
  },

editItem: async ({ request }) => {
    const data = await request.formData();

    // Get all form fields
    const id = data.get('id') as string;
    const title = data.get('title') as string;
    const bakkie = data.get('bakkie') as string;
    const capturePoint = data.get('capturePoint') as string;
    const status = data.get('status') as string;
    const newComment = data.get('newComment') as string;
    const startDate = (data.get('startDate') as string) || null;
    const endDate = (data.get('endDate') as string) || null;

    if (!id || !title || !capturePoint || !status) {
      return fail(400, { message: 'Missing required fields' });
    }

    // --- Get old item state for auditing ---
    const oldItem = db.prepare('SELECT * FROM Item WHERE id = ?').get(id) as {
      status: string;
      startDate: string | null;
      endDate: string | null;
    };
    const auditLogChanges: { message: string; comment?: string }[] = [];

    const tx = db.transaction(() => {
      // 1. Check for simple changes and add to audit log
      if (oldItem.status !== status) {
        auditLogChanges.push({
          message: `Swimlane moved from '${oldItem.status}' to '${status}'`
        });
      }
      if (oldItem.startDate !== startDate) {
        auditLogChanges.push({
          message: `Start Date changed to '${startDate || 'none'}'`
        });
      }
      if (oldItem.endDate !== endDate) {
        auditLogChanges.push({
          message: `End Date changed to '${endDate || 'none'}'`
        });
      }

      // 2. Update the main Item
      let themeId = null;
      if (bakkie) {
        // ... (this logic for finding/creating a bakkie/theme is unchanged)
        let theme = db.prepare('SELECT id FROM Theme WHERE name = ? AND roadmapId = 1').get(bakkie);
        if (!theme) {
          const themeInfo = db.prepare('INSERT INTO Theme (roadmapId, name) VALUES (1, ?)')
                            .run(bakkie);
          themeId = themeInfo.lastInsertRowid;
        } else {
          themeId = (theme as { id: number }).id;
        }
      }

      db.prepare(`
        UPDATE Item
        SET title = ?, status = ?, origin = ?, themeId = ?, startDate = ?, endDate = ?
        WHERE id = ?
      `).run(title, status, capturePoint, themeId, startDate, endDate, id);

      
      // 3. *** THIS IS THE NEW DoR SYNC LOGIC ***
      
      // Get all template items for this roadmap
      const allTemplateItems = db.prepare(`
        SELECT id, itemText FROM DoR_Template WHERE roadmapId = 1
      `).all() as { id: number; itemText: string }[];
      
      const upsertStatus = db.prepare(`
        INSERT INTO DoR_Status (itemId, templateId, isChecked)
        VALUES (?, ?, ?)
        ON CONFLICT(itemId, templateId) DO UPDATE SET
        isChecked = excluded.isChecked;
      `);
      
      // We need to get the *old* check status for auditing
      const oldDorList = db.prepare('SELECT templateId, isChecked FROM DoR_Status WHERE itemId = ?').all(id) as { templateId: number, isChecked: number }[];
      const oldDorMap = new Map(oldDorList.map(i => [i.templateId, i.isChecked]));

      for (const templateItem of allTemplateItems) {
        // Check if the item was submitted in the form
        const isChecked = data.get(`dor_template_${templateItem.id}`) === 'on' ? 1 : 0;
        
        // Sync this item with the database (INSERT or UPDATE)
        upsertStatus.run(id, templateItem.id, isChecked);
        
        // Check for audit log changes
        const oldChecked = oldDorMap.get(templateItem.id);
        if (oldChecked === undefined && isChecked === 1) {
          // A new item was created and checked
          auditLogChanges.push({
            message: `DoR item '${templateItem.itemText}' was CHECKED`
          });
        } else if (oldChecked !== undefined && oldChecked !== isChecked) {
          // An existing item's check status changed
          auditLogChanges.push({
            message: `DoR item '${templateItem.itemText}' was ${isChecked ? 'CHECKED' : 'UNCHECKED'}`
          });
        }
      }

      // 4. Add a comment if one was written
      if (newComment.trim().length > 0) {
        auditLogChanges.push({
          message: 'User added a comment',
          comment: newComment
        });
      }
      
      // 5. Save all audit log changes
      const insertAudit = db.prepare('INSERT INTO AuditLog (itemId, changeType, message, comment) VALUES (?, ?, ?, ?)');
      for (const change of auditLogChanges) {
        insertAudit.run(id, 'UPDATE', change.message, change.comment || null);
      }
    });

    try {
      tx();
      db.pragma('wal_checkpoint(TRUNCATE)'); // Force commit
      return { success: true };
    } catch (err) {
      console.error(err);
      return fail(500, { message: 'Database transaction failed' });
    }
  }
};