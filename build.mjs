import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeOfflineZip } from './scripts/offline-zip.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const template = await readFile(join(src, 'template.html'), 'utf8');
const marker = /\{\{INLINE:([a-z0-9.-]+)\}\}/g;
const names = [...new Set(Array.from(template.matchAll(marker), match => match[1]))];
const modules = new Map(await Promise.all(names.map(async name =>
  [name, await readFile(join(src, name), 'utf8')]
)));
const page = template.replace(marker, (_, name) => modules.get(name));
const option = process.argv[2];
const downloads = join(root, 'downloads');
const offlineFile = join(downloads, 'Godslayer-Layout-Studio.zip');
const offlineZip = () => makeOfflineZip(Buffer.from(page, 'utf8'));

if (option === '--check') {
  if (page !== await readFile(join(root, 'index.html'), 'utf8')) {
    throw new Error('index.html is out of date. Run node build.mjs.');
  }
  if (!(await readFile(offlineFile)).equals(offlineZip())) {
    throw new Error('The downloadable ZIP is out of date. Run node build.mjs.');
  }
} else if (option === '--site') {
  const routes = [
    ['', '', ''], ['comparison', 'studio', '布局对比'], ['architecture', 'arch', '原车与移植'],
    ['vehicle', 'vehicle', '车辆档案'], ['mods', 'mods', '改装前后'], ['widebody', 'widebody', '轮距与宽体'],
    ['packaging', 'packaging', '后轴对齐'], ['powertrain', 'power', '动力总成'], ['braking', 'braking', '制动与轮荷']
  ];
  for (const [route, entry, title] of routes) {
    const dir = join(root, 'dist', route);
    await mkdir(dir, { recursive: true });
    const html = entry ? page
      .replace('<html lang="zh-CN">', '<html lang="zh-CN" data-entry="' + entry + '">')
      .replace(/<title>[^<]*<\/title>/, '<title>' + title + ' · 弑神计划</title>') : page;
    await writeFile(join(dir, 'index.html'), html, 'utf8');
  }
} else if (option === undefined) {
  await mkdir(downloads, { recursive: true });
  await writeFile(join(root, 'index.html'), page, 'utf8');
  await writeFile(offlineFile, offlineZip());
} else {
  throw new Error('Usage: node build.mjs [--check | --site]');
}
