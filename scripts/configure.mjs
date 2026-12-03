import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const vscodeDir = path.join(rootDir, 'vscode');

// ---------------------------------------------------------------------------
// 1. Configure vscode/product.json (Open VSX, Branding & strip AI/telemetry hooks)
// ---------------------------------------------------------------------------
const productPath = path.join(vscodeDir, 'product.json');
const product = JSON.parse(fs.readFileSync(productPath, 'utf8'));

Object.assign(product, {
  nameShort: 'YLCodium',
  nameLong: 'YLCodium',
  applicationName: 'ylcodium',
  dataFolderName: '.vscode-yl',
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
  'defaultChatAgent',
  'chatParticipantRegistry',
  'aiConfig',
  'defaultAccount',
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

// ---------------------------------------------------------------------------
// 3. Lightweight, zero-conflict default overrides for AI UI settings
//    (Never fails the build if upstream renames/moves a setting.)
// ---------------------------------------------------------------------------
function walkTsFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTsFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

const settingPatches = [
  // AI / Copilot UI (verified effective on VS Code 1.149+)
  {
    name: 'chat.disableAIFeatures',
    keyPattern: /(?:['"]chat\.disableAIFeatures['"]|\[[^\]]*DisableAIFeatures[^\]]*\])\s*:\s*\{/g,
    fromPattern: 'false',
    toValue: 'true',
  },
  {
    name: 'chat.titleBar.openInAgentsWindow.enabled',
    keyPattern: /(?:['"]chat\.titleBar\.openInAgentsWindow\.enabled['"]|\[[^\]]*OpenInAgentsWindow[^\]]*\])\s*:\s*\{/g,
    fromPattern: 'true',
    toValue: 'false',
  },
  // VSCodium-aligned privacy, experiments & update defaults
  {
    name: 'telemetry.telemetryLevel',
    keyPattern: /(?:['"]telemetry\.telemetryLevel['"]|\[[^\]]*TELEMETRY_SETTING_ID[^\]]*\])\s*:\s*\{/g,
    fromPattern: 'TelemetryConfiguration\\.ON',
    toValue: 'TelemetryConfiguration.OFF',
  },
  {
    name: 'telemetry.feedback.enabled',
    keyPattern: /(?:['"]telemetry\.feedback\.enabled['"]|\[[^\]]*TELEMETRY_FEEDBACK[^\]]*\])\s*:\s*\{/g,
    fromPattern: 'true',
    toValue: 'false',
  },
  {
    name: 'telemetry.editStats.enabled',
    keyPattern: /['"]telemetry\.editStats\.enabled['"]\s*:\s*\{/g,
    fromPattern: 'true',
    toValue: 'false',
  },
  {
    name: 'workbench.enableExperiments',
    keyPattern: /['"]workbench\.enableExperiments['"]\s*:\s*\{/g,
    fromPattern: 'true',
    toValue: 'false',
  },
  {
    name: 'workbench.settings.enableNaturalLanguageSearch',
    keyPattern: /['"]workbench\.settings\.enableNaturalLanguageSearch['"]\s*:\s*\{/g,
    fromPattern: 'true',
    toValue: 'false',
  },
  {
    name: 'update.mode',
    keyPattern: /['"]update\.mode['"]\s*:\s*\{/g,
    fromPattern: `['"]default['"]`,
    toValue: `'none'`,
  },
];

function patchSettingBlock(content, patch) {
  let changed = false;
  let updated = content;
  patch.keyPattern.lastIndex = 0;

  let match;
  while ((match = patch.keyPattern.exec(updated)) !== null) {
    const startIdx = match.index + match[0].length;
    // Find matching closing brace of this property object (small bounded scan)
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
    // Match both bare `default:` and quoted `'default':` / `"default":`
    const defaultRegex = new RegExp(`((?:^|[,{\\s])['"]?default['"]?\\s*:\\s*)(?:${patch.fromPattern})(?=[,\\s}])`);
    if (defaultRegex.test(block)) {
      const newBlock = block.replace(defaultRegex, `$1${patch.toValue}`);
      updated = updated.slice(0, startIdx) + newBlock + updated.slice(i);
      changed = true;
      patch.keyPattern.lastIndex = startIdx + newBlock.length;
    }
  }

  return { changed, content: updated };
}

const scanRoots = [
  path.join(vscodeDir, 'src', 'vs', 'workbench'),
  path.join(vscodeDir, 'src', 'vs', 'platform'),
];
const tsFiles = scanRoots.flatMap((dir) => walkTsFiles(dir));

for (const patch of settingPatches) {
  let hitCount = 0;
  for (const file of tsFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    if (!raw.includes('default')) continue;
    const res = patchSettingBlock(raw, patch);
    if (res.changed) {
      fs.writeFileSync(file, res.content);
      hitCount++;
      console.log(`[defaults] Updated ${patch.name} -> ${patch.toValue} in ${path.relative(vscodeDir, file)}`);
    }
  }
  if (hitCount === 0) {
    console.warn(`[defaults] Warning: could not find ${patch.name} default registration (skipped safely).`);
  }
}
