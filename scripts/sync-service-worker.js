const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const sourcePath = path.join(root, 'public/sw.js');
const outputPath = path.join(root, 'dist/blecklangular/browser/sw.js');
const serviceWorker = fs.readFileSync(sourcePath, 'utf8');
const expectedCacheName = `const CACHE_NAME = 'vinschgerbleckl-${packageJson.version}';`;

if (!serviceWorker.includes(expectedCacheName)) {
  throw new Error(`public/sw.js cache version does not match ${packageJson.version}.`);
}

if (!fs.existsSync(outputPath)) {
  throw new Error(`Built service worker not found at ${path.relative(root, outputPath)}.`);
}

fs.copyFileSync(sourcePath, outputPath);
console.log(`Copied service worker for version ${packageJson.version} into the build.`);
