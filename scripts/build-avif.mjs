#!/usr/bin/env node
// build-avif.mjs — AVIF-копии картинок сайта: рядом с каждым png/jpg/webp в src/assets/images
// кладём .avif (quality 60). Отдачей управляет nginx (scripts/nginx-avif.sh): браузеру с
// Accept: image/avif отдаётся .avif, остальным — исходник. Файлы на месте — всегда есть фолбэк.
// Иконки приложения (manifest, favicon) НЕ трогаем: маскируемые иконки должны остаться png.
// Запуск: node scripts/build-avif.mjs [--check]  (check — только сверить, что .avif свежие)
import { readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const KOREN = new URL('..', import.meta.url).pathname;
const PAPKA = path.join(KOREN, 'src/assets/images');
const SKIP = /(icon|favicon)/i;

function fajly(dir) {
  const out = [];
  for (const imya of readdirSync(dir)) {
    const polnyj = path.join(dir, imya);
    if (statSync(polnyj).isDirectory()) out.push(...fajly(polnyj));
    else if (/\.(png|jpe?g|webp)$/i.test(imya) && !SKIP.test(imya)) out.push(polnyj);
  }
  return out;
}

const vse = fajly(PAPKA);
let sdelano = 0, propuscheno = 0, bylo = 0;
for (const f of vse) {
  const avif = f.replace(/\.(png|jpe?g|webp)$/i, '.avif');
  if (process.argv.includes('--check')) {
    if (!existsSync(avif) || statSync(avif).mtime < statSync(f).mtime) { console.log('устарел/нет:', path.relative(KOREN, avif)); propuscheno++; }
    else bylo++;
    continue;
  }
  if (existsSync(avif) && statSync(avif).mtime >= statSync(f).mtime) { bylo++; continue; }
  await sharp(f).avif({ quality: 60, effort: 4 }).toFile(avif);
  sdelano++;
  const a = statSync(f).size, b = statSync(avif).size;
  console.log(`${path.relative(KOREN, avif)}  ${(a / 1024).toFixed(0)} → ${(b / 1024).toFixed(0)} КБ`);
}
console.log(`\nготово: ${sdelano} новых, ${bylo} свежих${propuscheno ? `, ${propuscheno} устарели` : ''} из ${vse.length}`);
process.exit(propuscheno ? 1 : 0);
