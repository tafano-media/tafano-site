// Print the Google Drive folder layout that mirrors the website.
//   node scripts/drive-layout.mjs          tree for people
//   node scripts/drive-layout.mjs --json   JSON for Claude to create folders
// Built from src/data/divisions.ts, so adding a division there adds its
// Drive folders here. See docs/google-drive.md.
import { driveLayout, renderTree } from './drive-lib.mjs';

const layout = driveLayout();
console.log(process.argv.includes('--json') ? JSON.stringify(layout, null, 2) : renderTree(layout).join('\n'));
