// Copies the Chrome extension's interface and background logic (apps/extension) into ui/dist, unchanged, and adds the
// desktop layer (ui/platform.js) in front of it. The extension stays the single source: nothing is edited by hand here.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const ext = join(here, '../../extension');
const dist = join(here, '../ui/dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
for (const d of ['popup', 'lib', 'background', 'icons']) cpSync(join(ext, d), join(dist, d), { recursive: true });
cpSync(join(here, '../ui/platform.js'), join(dist, 'platform.js'));
for (const f of ['desktop.js', 'tray-logic.js', 'media-logic.js']) cpSync(join(here, '../ui', f), join(dist, f));
// One window runs both halves of the extension: the background scheduler first (as Firefox's background page does),
// then the popup. platform.js must load before either, as a classic script.
let html = readFileSync(join(ext, 'popup/popup.html'), 'utf8');
const popupScript = '<script type="module" src="popup.js"></script>';
if (!html.includes(popupScript)) throw new Error('popup.html changed: update sync-ui.mjs');
html = html.replace(popupScript, [
  '<script src="../platform.js"></script>',
  '<script type="module" src="../background/service-worker.js"></script>',
  popupScript,
  '<script type="module" src="../desktop.js"></script>',
].join('\n    '));
writeFileSync(join(dist, 'popup/index.html'), html);
console.log('desktop ui synced from apps/extension');
