// scripts/fix-sort.ts
import { db } from '../src/lib/server/database';

console.log('Fixing any NULL sortOrder values in DoR_Template...');

try {
  // 1. Find any items with a NULL sortOrder
  const nullSortItems = db
    .prepare('SELECT id FROM DoR_Template WHERE sortOrder IS NULL AND roadmapId = 1')
    .all() as { id: number }[];

  // 2. If we find any, fix them
  if (nullSortItems.length > 0) {
    console.log(`Back-filling sortOrder for ${nullSortItems.length} items...`);
    // Get the current highest sortOrder
    const maxSort = (db
      .prepare('SELECT MAX(sortOrder) as max FROM DoR_Template WHERE roadmapId = 1')
      .get() as { max: number | null })?.max || 0;

    const tx = db.transaction(() => {
      const update = db.prepare('UPDATE DoR_Template SET sortOrder = ? WHERE id = ?');
      let i = 1;
      for (const item of nullSortItems) {
        update.run(maxSort + i, item.id);
        i++;
      }
    });
    tx();
    console.log('Sort order for old items has been fixed.');
  } else {
    console.log('No items needed fixing.');
  }
} catch (err) {
  console.error('Error fixing sort order:', err);
}