const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dryRun = process.argv.slice(2).includes('--dry-run');
const packagePath = path.join(root, 'package.json');
const lockPath = path.join(root, 'package-lock.json');
const homePath = path.join(root, 'src/app/pages/home/home.html');
const workerPath = path.join(root, 'public/sw.js');

const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
const packageLock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(packageJson.version);

if (!match) {
  throw new Error(`Expected a stable x.y.z version, received "${packageJson.version}".`);
}

const currentVersion = packageJson.version;
const nextVersion = `${match[1]}.${match[2]}.${Number(match[3]) + 1}`;

if (
  packageLock.version !== currentVersion ||
  packageLock.packages?.['']?.version !== currentVersion
) {
  throw new Error('package-lock.json version does not match package.json.');
}

function replaceExactlyOnce(content, oldValue, newValue, filePath) {
  const firstIndex = content.indexOf(oldValue);
  if (firstIndex === -1 || content.indexOf(oldValue, firstIndex + oldValue.length) !== -1) {
    throw new Error(`Expected exactly one "${oldValue}" in ${path.relative(root, filePath)}.`);
  }

  return `${content.slice(0, firstIndex)}${newValue}${content.slice(firstIndex + oldValue.length)}`;
}

const home = fs.readFileSync(homePath, 'utf8');
const worker = fs.readFileSync(workerPath, 'utf8');
const homeVersionMatches = [
  ...home.matchAll(/<span class="version-label">(Beta )?v(\d+\.\d+\.\d+)<\/span>/g),
];
const oldCacheName = `const CACHE_NAME = 'vinschgerbleckl-${currentVersion}';`;

if (homeVersionMatches.length !== 1 || homeVersionMatches[0][2] !== currentVersion) {
  throw new Error('Expected exactly one current version label in home.html.');
}

const oldHomeVersion = homeVersionMatches[0][0];
const newHomeVersion = oldHomeVersion.replace(`v${currentVersion}`, `v${nextVersion}`);

const updates = [
  {
    path: packagePath,
    content: `${JSON.stringify({ ...packageJson, version: nextVersion }, null, 2)}\n`,
  },
  {
    path: lockPath,
    content: `${JSON.stringify({
      ...packageLock,
      version: nextVersion,
      packages: {
        ...packageLock.packages,
        '': {
          ...packageLock.packages[''],
          version: nextVersion,
        },
      },
    }, null, 2)}\n`,
  },
  {
    path: homePath,
    content: replaceExactlyOnce(home, oldHomeVersion, newHomeVersion, homePath),
  },
  {
    path: workerPath,
    content: replaceExactlyOnce(
      worker,
      oldCacheName,
      `const CACHE_NAME = 'vinschgerbleckl-${nextVersion}';`,
      workerPath,
    ),
  },
];

if (!dryRun) {
  for (const update of updates) {
    fs.writeFileSync(update.path, update.content);
  }
}

console.log(`${dryRun ? 'Would bump' : 'Bumped'} version ${currentVersion} -> ${nextVersion}.`);
