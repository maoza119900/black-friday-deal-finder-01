// Dev tool: take the screenshots in shots.json with the headless Chrome shell
// and convert them to JPEG (quality 82) under screenshots/.
// Usage: node tools/shots.mjs [--port 8091]
// Serves app/ itself on a throwaway port, so no server needs to be running.
// This file is a development tool: main.ts copies only app/ and screenshots/
// to /output, so it never reaches the entry.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const portArg = process.argv.indexOf('--port');
const port = portArg === -1 ? 8091 : Number(process.argv[portArg + 1]);
const chrome =
  '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const outDir = join(here, 'screenshots');
mkdirSync(outDir, { recursive: true });

const server = spawn(process.execPath, [join(here, 'serve.ts'), '--port', String(port)], {
  stdio: 'ignore',
});

async function waitForServer(tries = 30) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/index.html`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('server did not come up');
}

function toJpeg(pngPath, jpgPath) {
  // Pillow is the local converter; fall back to keeping the PNG if it is absent.
  try {
    execFileSync('python3', [
      '-c',
      "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], 'JPEG', quality=82)",
      pngPath,
      jpgPath,
    ]);
    return true;
  } catch {
    return false;
  }
}

try {
  await waitForServer();
  for (const shot of shots) {
    const tmp = join(outDir, `.tmp-${shot.file.replace(/\.jpg$/, '.png')}`);
    const dest = join(outDir, shot.file);
    execFileSync(
      chrome,
      [
        '--no-sandbox',
        '--disable-gpu',
        '--hide-scrollbars',
        `--window-size=${shot.viewport.width},${shot.viewport.height}`,
        '--virtual-time-budget=6000',
        `--screenshot=${tmp}`,
        `http://127.0.0.1:${port}/${shot.path}`,
      ],
      { stdio: 'ignore' },
    );
    const converted = toJpeg(tmp, dest);
    if (!converted) {
      // No converter: keep the PNG bytes under the .jpg name is wrong, so
      // rename the file to .png and stop — the operator must fix the name.
      throw new Error('PIL is required to write JPEG screenshots');
    }
    rmSync(tmp);
    const size = statSync(dest).size;
    const dim = JSON.parse(
      execFileSync('python3', [
        '-c',
        "import sys, json; from PIL import Image; im = Image.open(sys.argv[1]); print(json.dumps(im.size))",
        dest,
      ]).toString(),
    );
    const ok = size <= 262144 && Math.max(...dim) <= 1280 && Math.min(...dim) >= 360;
    console.log(`${shot.file}: ${dim[0]}x${dim[1]}, ${size} bytes ${ok ? 'OK' : 'OUT OF LIMITS'}`);
    if (!ok) process.exitCode = 1;
  }
} finally {
  server.kill();
  // Never leave a half-converted temp screenshot behind.
  for (const shot of shots) {
    const tmp = join(outDir, `.tmp-${shot.file.replace(/\.jpg$/, '.png')}`);
    if (existsSync(tmp)) rmSync(tmp);
  }
}
