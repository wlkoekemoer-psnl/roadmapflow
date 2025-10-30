// scripts/resequence.ts
import { db } from '../src/lib/server/database';

console.log('Resequencing all DoR_Template items...');

try {
  // 1. Get all items in their current, messy order
  const items = db.prepare(`
    SELECT id FROM DoR_Template 
    WHERE roadmapId = 1 
    ORDER BY sortOrder, id
  `).all() as { id: number }[];

  // 2. Re-assign their sortOrder from 1, 2, 3...
  const tx = db.transaction(() => {
    const update = db.prepare('UPDATE DoR_Template SET sortOrder = ? WHERE id = ?');
    let i = 1;
    for (const item of items) {
      update.run(i, item.id);
      i++;
    }
  });
  tx();

  console.log(`Successfully resequenced ${items.length} items.`);
} catch (err) {
  console.error('Error resequencing items:', err);
}