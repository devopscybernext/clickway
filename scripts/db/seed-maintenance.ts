// Fills Cybernext InHouse > Internal > Maintenance with sample sites, so the page can be looked at before the real list
// is typed in (or uploaded) by the Super Admin. Does nothing when the tab already has rows.
//   npm run db:seed-maintenance
// Remove the samples again by deleting them on the page (Edit, then the bin on each card).
import './env';
import { closePool, getPool, insertRow } from '../../lib/data/mysql';
import { INHOUSE_SHEET_ID } from '../../lib/config';

const TAB = 'Maintenance';

const SAMPLES: Record<string, string>[] = [
  { Name: "Kandace Chimbiri", Status: "In Progress", 'Short Description': "Monthly WordPress updates, daily backups and uptime monitoring for the author portfolio site.", 'Website Link': "https://example.com", 'Doc File': "https://docs.google.com/document/d/sample-kandace", Platform: "Wordpress", Category: "Monthly" },
  { Name: "Austin Birth Centers", Status: "Complete", 'Short Description': "Security patches, plugin updates and a monthly performance report.", 'Website Link': "https://example.com", 'Doc File': "https://docs.google.com/document/d/sample-austin", Platform: "Wordpress", Category: "Monthly" },
  { Name: "Topfly Logistics", Status: "Pending", 'Short Description': "Content changes on request, speed checks and a quarterly SEO health review.", 'Website Link': "https://example.com", 'Doc File': "", Platform: "Wordpress", Category: "Quarterly" },
  { Name: "Defensive Insurance", Status: "In Review", 'Short Description': "Plan is under review: moving to a yearly plan with more hours.", 'Website Link': "https://example.com", 'Doc File': "https://docs.google.com/document/d/sample-defensive", Platform: "Wordpress", Category: "Yearly" },
  { Name: "Simpli Legal", Status: "Complete", 'Short Description': "Weekly backups, legal page updates and form testing.", 'Website Link': "https://example.com", 'Doc File': "https://docs.google.com/document/d/sample-simpli", Platform: "Webflow", Category: "Weekly" },
  { Name: "StrongSuit", Status: "In Progress", 'Short Description': "The contact form stopped sending mail; a fix is in progress.", 'Website Link': "https://example.com", 'Doc File': "", Platform: "Next.js", Category: "6 Months" },
  { Name: "Vigora Bloom", Status: "Pending", 'Short Description': "Shopify theme updates, app checks and checkout monitoring.", 'Website Link': "https://example.com", 'Doc File': "https://docs.google.com/document/d/sample-vigora", Platform: "Shopify", Category: "Monthly" },
  { Name: "Cruxley Goods", Status: "In Review", 'Short Description': "New store being prepared on the staging site; maintenance starts at launch.", 'Website Link': "", 'Doc File': "https://docs.google.com/document/d/sample-cruxley", Platform: "Shopify", Category: "Quarterly" },
];

async function main() {
  const [rows] = await getPool().query<{ n: number }[] & import('mysql2').RowDataPacket[]>('SELECT COUNT(*) AS n FROM inhouse_maintenance');
  if (Number(rows[0].n) > 0) { console.log(`Maintenance already has ${rows[0].n} rows: nothing added.`); return; }
  for (const s of SAMPLES) await insertRow(INHOUSE_SHEET_ID, TAB, s, null);
  console.log(`Added ${SAMPLES.length} sample maintenance sites.`);
}

main()
  .catch(err => { console.error(err instanceof Error ? err.message : err); process.exitCode = 1; })
  .finally(closePool);
