import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const vscodeDir = path.join(rootDir, 'vscode');

// ---------------------------------------------------------------------------
// 1. Configure vscode/product.json (Open VSX, Branding & strip telemetry URLs)
//    NOTE: Keep `defaultChatAgent` intact — VS Code 1.149+ throws at renderer
//    startup (`onboardingVariationA.ts`) if `defaultChatAgent` is missing.
//    AI UI is cleanly disabled via `chat.disableAIFeatures: true` below.
// ---------------------------------------------------------------------------
const productPath = path.join(vscodeDir, 'product.json');
const product = JSON.parse(fs.readFileSync(productPath, 'utf8'));

Object.assign(product, {
  nameShort: 'YLCodium',
  nameLong: 'YLCodium',
  applicationName: 'ylcodium',
  dataFolderName: '.vscode-yl',
  sharedDataFolderName: '.vscode-yl-shared',
  serverApplicationName: 'ylcodium-server',
  serverDataFolderName: '.vscode-yl-server',
  tunnelApplicationName: 'ylcodium-tunnel',
  urlProtocol: 'ylcodium',
  win32MutexName: 'ylcodium',
  win32DirName: 'YLCodium',
  win32NameVersion: 'YLCodium',
  win32RegValueName: 'YLCodium',
  win32AppUserModelId: 'YLCodium.Editor',
  win32ShellNameShort: 'YLCodium',
  win32TunnelServiceMutex: 'ylcodium-tunnelservice',
  win32TunnelMutex: 'ylcodium-tunnel',
  win32x64AppId: '{{7A4C2E91-5B18-4D3F-9C82-1E6F3A4B8D01}}',
  win32arm64AppId: '{{7A4C2E91-5B18-4D3F-9C82-1E6F3A4B8D02}}',
  win32x64UserAppId: '{{7A4C2E91-5B18-4D3F-9C82-1E6F3A4B8D03}}',
  win32arm64UserAppId: '{{7A4C2E91-5B18-4D3F-9C82-1E6F3A4B8D04}}',
  extensionsGallery: {
    serviceUrl: 'https://open-vsx.org/vscode/gallery',
    itemUrl: 'https://open-vsx.org/vscode/item',
    cacheUrl: 'https://open-vsx.org/vscode/gallery',
    controlUrl: '',
    recommendationsUrl: '',
  },
});

const keysToDelete = [
  'tasConfig',
  'experimentsUrl',
  'npsSurveyUrl',
  'cesSurveyUrl',
  'telemetryEndpoint',
  'aiKey',
  'appCenter',
];

const removedKeys = [];
for (const key of keysToDelete) {
  if (key in product) {
    delete product[key];
    removedKeys.push(key);
  }
}

fs.writeFileSync(productPath, JSON.stringify(product, null, 2) + '\n');
console.log(`[product.json] Configured YLCodium branding & Open VSX.`);
console.log(`[product.json] Removed keys: ${removedKeys.length ? removedKeys.join(', ') : '(none present)'}`);

// ---------------------------------------------------------------------------
// 2. Replace Windows icons, Inno Setup bitmaps & empty-editor watermark SVGs
// ---------------------------------------------------------------------------
const srcWin32Icons = path.join(rootDir, 'assets', 'win32');
const dstWin32Icons = path.join(vscodeDir, 'resources', 'win32');

if (fs.existsSync(srcWin32Icons) && fs.existsSync(dstWin32Icons)) {
  const files = fs.readdirSync(srcWin32Icons);
  for (const file of files) {
    fs.copyFileSync(path.join(srcWin32Icons, file), path.join(dstWin32Icons, file));
  }
  console.log(`[icons] Copied ${files.length} Windows icon/installer assets to vscode/resources/win32.`);
} else {
  console.warn('[icons] Skipped win32 icon copy (source or destination missing).');
}

const letterpressDir = path.join(vscodeDir, 'src', 'vs', 'workbench', 'browser', 'parts', 'editor', 'media');
if (fs.existsSync(letterpressDir)) {
  const watermarkMap = [
    ['letterpress-dark.svg', path.join(rootDir, 'assets', 'letterpress-dark.svg')],
    ['letterpress-hcDark.svg', path.join(rootDir, 'assets', 'letterpress-dark.svg')],
    ['letterpress-light.svg', path.join(rootDir, 'assets', 'letterpress-light.svg')],
    ['letterpress-hcLight.svg', path.join(rootDir, 'assets', 'letterpress-light.svg')],
  ];
  let replacedWatermarks = 0;
  for (const [targetName, srcPath] of watermarkMap) {
    const dstPath = path.join(letterpressDir, targetName);
    if (fs.existsSync(dstPath) && fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, dstPath);
      replacedWatermarks++;
    }
  }
  console.log(`[icons] Replaced ${replacedWatermarks} empty-editor watermark SVGs.`);
}

// Replace all internal workbench/welcome `code-icon.svg` (titlebar top-left icon & Welcome tab icon)
const masterIconSvg = path.join(rootDir, 'assets', 'icon.svg');
function findNamedFiles(dir, targetNames, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'test' || entry.name === 'tests') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findNamedFiles(full, targetNames, out);
    } else if (entry.isFile() && targetNames.has(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

if (fs.existsSync(masterIconSvg)) {
  const iconTargets = [
    ...findNamedFiles(path.join(vscodeDir, 'src', 'vs'), new Set(['code-icon.svg'])),
    ...findNamedFiles(path.join(vscodeDir, 'resources'), new Set(['code-icon.svg'])),
  ];
  for (const target of iconTargets) {
    fs.copyFileSync(masterIconSvg, target);
    console.log(`[icons] Replaced ${path.relative(vscodeDir, target)}`);
  }
  if (iconTargets.length === 0) {
    console.warn('[icons] Warning: no code-icon.svg found to replace.');
  }
}

const serverFavicon = path.join(vscodeDir, 'resources', 'server', 'favicon.ico');
const srcCodeIco = path.join(srcWin32Icons, 'code.ico');
if (fs.existsSync(serverFavicon) && fs.existsSync(srcCodeIco)) {
  fs.copyFileSync(srcCodeIco, serverFavicon);
  console.log('[icons] Replaced resources/server/favicon.ico');
}

// ---------------------------------------------------------------------------
// 3. Lightweight, zero-conflict default overrides for AI & VSCodium settings
//    Two-pass symbol resolution: finds literal setting keys AND any const/enum
//    identifiers bound to those keys, then flips their `default:` value safely.
// ---------------------------------------------------------------------------
function walkTsFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'test' || entry.name === 'tests' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTsFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') && !entry.name.endsWith('.d.ts')) {
      out.push(full);
    }
  }
  return out;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const settingPatches = [
  // AI / Copilot UI (verified effective on VS Code 1.149+)
  {
    name: 'chat.disableAIFeatures',
    fromPattern: 'false',
    toValue: 'true',
  },
  {
    name: 'chat.titleBar.openInAgentsWindow.enabled',
    fromPattern: 'true',
    toValue: 'false',
  },
  // VSCodium-aligned privacy, experiments & update defaults
  {
    name: 'telemetry.telemetryLevel',
    fromPattern: 'TelemetryConfiguration\\.ON',
    toValue: 'TelemetryConfiguration.OFF',
  },
  {
    name: 'telemetry.feedback.enabled',
    fromPattern: 'true',
    toValue: 'false',
  },
  {
    name: 'telemetry.editStats.enabled',
    fromPattern: 'true',
    toValue: 'false',
  },
  {
    name: 'workbench.enableExperiments',
    fromPattern: 'true',
    toValue: 'false',
  },
  {
    name: 'workbench.settings.enableNaturalLanguageSearch',
    fromPattern: 'true',
    toValue: 'false',
  },
  {
    name: 'update.mode',
    fromPattern: `['"]default['"]`,
    toValue: `'none'`,
  },
  // Open VSX does not sign VSIX packages with Microsoft's Marketplace certificate
  {
    name: 'extensions.verifySignature',
    fromPattern: 'true',
    toValue: 'false',
  },
];

const tsFiles = walkTsFiles(path.join(vscodeDir, 'src', 'vs'));
const fileCache = new Map();
for (const file of tsFiles) {
  fileCache.set(file, fs.readFileSync(file, 'utf8'));
}

// Pass 1: discover any const/enum identifiers assigned to each setting string
function discoverIdentifiers(settingName) {
  const escaped = escapeRegExp(settingName);
  const assignRe = new RegExp(`\\b([A-Za-z_][A-Za-z0-9_]*)\\s*(?::\\s*string\\s*)?=\\s*['"]${escaped}['"]`, 'g');
  const ids = new Set();
  for (const content of fileCache.values()) {
    if (!content.includes(settingName)) continue;
    assignRe.lastIndex = 0;
    let m;
    while ((m = assignRe.exec(content)) !== null) {
      ids.add(m[1]);
    }
  }
  return [...ids];
}

function patchSettingBlock(content, keyPattern, patch) {
  let changed = false;
  let updated = content;
  keyPattern.lastIndex = 0;

  let match;
  while ((match = keyPattern.exec(updated)) !== null) {
    const startIdx = match.index + match[0].length;
    let depth = 1;
    let i = startIdx;
    const limit = Math.min(updated.length, startIdx + 3000);
    while (i < limit && depth > 0) {
      const ch = updated[i];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      i++;
    }
    if (depth !== 0) continue;

    const block = updated.slice(startIdx, i);
    const defaultRegex = new RegExp(`((?:^|[,{\\s])['"]?default['"]?\\s*:\\s*)(?:${patch.fromPattern})(?=[,\\s}])`);
    if (defaultRegex.test(block)) {
      const newBlock = block.replace(defaultRegex, `$1${patch.toValue}`);
      updated = updated.slice(0, startIdx) + newBlock + updated.slice(i);
      changed = true;
      keyPattern.lastIndex = startIdx + newBlock.length;
    }
  }

  return { changed, content: updated };
}

// Pass 2: apply patches for literal key or `[...<identifier>]: {`
for (const patch of settingPatches) {
  const ids = discoverIdentifiers(patch.name);
  const escapedName = escapeRegExp(patch.name);
  const keyAlternatives = [`['"]${escapedName}['"]`];
  for (const id of ids) {
    keyAlternatives.push(`\\[(?:[A-Za-z0-9_.]+\\.)?${escapeRegExp(id)}\\]`);
  }
  const keyPattern = new RegExp(`(?:${keyAlternatives.join('|')})\\s*:\\s*\\{`, 'g');

  let hitCount = 0;
  for (const [file, raw] of fileCache.entries()) {
    if (!raw.includes('default')) continue;
    if (!raw.includes(patch.name) && !ids.some((id) => raw.includes(id))) continue;
    const res = patchSettingBlock(raw, keyPattern, patch);
    if (res.changed) {
      fs.writeFileSync(file, res.content);
      fileCache.set(file, res.content);
      hitCount++;
      console.log(`[defaults] Updated ${patch.name} -> ${patch.toValue} in ${path.relative(vscodeDir, file)}`);
    }
  }
  if (hitCount === 0) {
    console.warn(`[defaults] Warning: could not find ${patch.name} default registration (ids=${ids.join(',') || 'none'}).`);
  }
}

// Also flip the Node-side fallback in extensionManagementService.ts when
// `extensions.verifySignature` is undefined: `isBoolean(value) ? value : true` -> `: false`
const verifySigFallbackRe = /(getValue\(\s*VerifyExtensionSignatureConfigKey\s*\)\s*;[\s\S]{0,120}?isBoolean\(\s*value\s*\)\s*\?\s*value\s*:\s*)true\b/g;
let fallbackHits = 0;
for (const [file, raw] of fileCache.entries()) {
  if (!raw.includes('VerifyExtensionSignatureConfigKey')) continue;
  verifySigFallbackRe.lastIndex = 0;
  if (verifySigFallbackRe.test(raw)) {
    const updated = raw.replace(verifySigFallbackRe, '$1false');
    fs.writeFileSync(file, updated);
    fileCache.set(file, updated);
    fallbackHits++;
    console.log(`[defaults] Updated VerifyExtensionSignatureConfigKey fallback -> false in ${path.relative(vscodeDir, file)}`);
  }
}
if (fallbackHits === 0) {
  console.warn('[defaults] Warning: could not find VerifyExtensionSignatureConfigKey Node fallback (skipped safely).');
}
