// scripts/cleanitems.ts
import { db } from '../src/lib/server/database';

console.log('Cleaning all items, DoR status, and audit logs...');

try {
  // We must delete in this order to avoid foreign key errors,
  // since AuditLog and DoR_Status depend on Item.
  
  db.exec('DELETE FROM AuditLog;');
  db.exec('DELETE FROM DoR_Status;');
  db.exec('DELETE FROM Item;');

  // Reset the auto-increment counters for just these tables
  db.exec("DELETE FROM sqlite_sequence WHERE name IN ('AuditLog', 'DoR_Status', 'Item');");

  console.log('All items cleaned. Roadmaps, Themes, and DoR templates are preserved.');

} catch (err) {
  console.error('Error cleaning items:', err);
}