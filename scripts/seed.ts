// scripts/seed.ts
import { db } from '../src/lib/server/database';

console.log('Seeding database with full, linked data...');

try {
  const tx = db.transaction(() => {
    // 1. Create the "2025" Roadmap
    const rInfo = db.prepare('INSERT INTO Roadmap (name, year, status) VALUES (?, ?, ?)')
                    .run('2025 Annual Plan', 2025, 'active');
    const roadmapId = rInfo.lastInsertRowid;
    console.log(`Created Roadmap ID: ${roadmapId}`);

    // 2. *** THIS IS THE FIX ***
    // Create a default "Bakkie" (Theme) FIRST
    const tInfo = db.prepare('INSERT INTO Theme (roadmapId, name) VALUES (?, ?)')
                        .run(roadmapId, 'Core Auth');
    const themeId = tInfo.lastInsertRowid;
    console.log(`Created Theme ID: ${themeId}`);

    // 3. Create a default DoR Template
    const dorTemplate = [
      'Business case defined',
      'User stories written',
      'UI/UX designs approved'
    ];
    let dorTemplateIds: number[] = [];
    let i = 1;
    for (const itemText of dorTemplate) {
      const dorInfo = db.prepare('INSERT INTO DoR_Template (roadmapId, itemText, sortOrder) VALUES (?, ?, ?)')
                        .run(roadmapId, itemText, i);
      dorTemplateIds.push(dorInfo.lastInsertRowid as number);
      i++;
    }
    console.log(`Created ${dorTemplateIds.length} default DoR items.`);

    // 4. Create a "LATER" item (using the themeId from Step 2)
    const item1Info = db.prepare(`
      INSERT INTO Item (roadmapId, themeId, title, status, origin)
      VALUES (?, ?, ?, ?, ?)
    `).run(roadmapId, themeId, '[P-001] User Login', 'LATER', 'planned');
    const item1Id = item1Info.lastInsertRowid;

    // 5. Create a "NEXT" item (with no theme)
    const item2Info = db.prepare(`
      INSERT INTO Item (roadmapId, themeId, title, status, origin)
      VALUES (?, ?, ?, ?, ?)
    `).run(roadmapId, null, '[P-002] Dark Mode', 'NEXT', 'in-year');
    const item2Id = item2Info.lastInsertRowid;
    console.log(`Created items ${item1Id} and ${item2Id}.`);

    // 6. Create the DoR_Status checklist for BOTH items
    const insertStatus = db.prepare('INSERT INTO DoR_Status (itemId, templateId, isChecked) VALUES (?, ?, 0)');
    for (const dorId of dorTemplateIds) {
      insertStatus.run(item1Id, dorId);
      insertStatus.run(item2Id, dorId);
    }
    console.log('Created DoR_Status checklists for seed items.');
  });
  
  tx();
  console.log('Database seeded successfully.');

} catch (err) {
  console.error('Error seeding database:', err);
}