// Данные поиска для панели kor-nil.ru/admin/: запросы Вебмастера с CTR и позицией, страницы по
// просмотрам, число страниц в индексе. Ключ Яндекса остаётся на сервере: панель читает готовый
// admin/seo.json, закрытый той же сессией. Только суммы, данных людей нет.
// Запуск: cron раз в день; `--dry` печатает файл, ничего не записывая.
'use strict';
const { fs, path, today, shift, metrika, wm, popular, queryDays, pagePath } = require('./common');

const SITE = process.env.KOR_NIL_SITE || '/root/kor-nil-site';
const FAJL = path.join(SITE, 'admin', 'seo.json');
// Закрытые разделы и страницы по скрытым ссылкам — не аудитория сайта.
const SKRYTO = /^\/(dom|d-[0-9a-f]+|otzyv|admin)(\/|$)/;

const summa = (days, d1, d2) => days.filter((d) => d.date >= d1 && d.date <= d2)
  .reduce((s, d) => ({ pokazy: s.pokazy + d.shows, kliky: s.kliky + d.clicks }), { pokazy: 0, kliky: 0 });

async function prosmotry(d1, d2) {
  const r = await metrika({ date1: d1, date2: d2, metrics: 'ym:pv:pageviews', dimensions: 'ym:pv:URLPath', sort: '-ym:pv:pageviews', limit: '100' });
  const po = new Map();
  for (const x of r.data) {
    const adres = x.dimensions[0].name;
    if (!SKRYTO.test(adres)) po.set(adres, x.metrics[0]);
  }
  return po;
}

async function sobrat() {
  // Вебмастер досчитывает статистику с отставанием в пару дней: окно заканчиваем последним днём с данными
  const hist = await queryDays(shift(today, -75), today);
  const po = hist.lastDate || shift(today, -3);
  const d7 = shift(po, -6), d30 = shift(po, -29), b7 = shift(po, -13), b30 = shift(po, -59);
  // Грабля 12.12.2026: окна «60 дней» Вебмастер внезапно отдаёт пустыми (count:0), «90 дней» — живые.
  // Окно держим длинным и подпись в панели меняем вместе с числом здесь.
  const d60 = shift(po, -89);

  const [zaprosy, p7, p30, svodka, indeksIstoriya] = await Promise.all([
    popular(d60, po, 50),
    prosmotry(d7, po),
    prosmotry(d30, po),
    wm('/summary'),
    wm(`/search-urls/in-search/history?date_from=${shift(po, -40)}&date_to=${po}`),
  ]);

  const adresy = [...p30.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
  const istoriya = (indeksIstoriya.history || []).filter((p) => p.value > 0);

  return {
    obnovleno: new Date().toISOString(),
    dannye_po: po,
    zaprosy_dney: 90,
    pokazy: {
      n7: summa(hist.days, d7, po), b7: summa(hist.days, b7, shift(po, -7)),
      n30: summa(hist.days, d30, po), b30: summa(hist.days, b30, shift(po, -30)),
    },
    indeks: {
      stranic: svodka.searchable_pages_count || 0,
      bylo: istoriya.length > 1 ? istoriya[0].value : null,
      bylo_data: istoriya.length > 1 ? istoriya[0].date.slice(0, 10) : null,
    },
    zaprosy: zaprosy.map((q) => ({
      tekst: q.text, pokazy: q.shows, kliky: q.clicks,
      ctr: q.shows ? Math.round((q.clicks / q.shows) * 1000) / 10 : 0,
      mesto: Math.round(q.pos * 10) / 10,
    })),
    stranicy: adresy.map(([adres, n30]) => ({
      nazvanie: pagePath(adres), adres, d7: p7.get(adres) || 0, d30: n30,
    })),
  };
}

sobrat().then((dannye) => {
  const tekst = JSON.stringify(dannye);
  if (process.argv.includes('--dry')) return console.log(JSON.stringify(dannye, null, 1));
  // Через временный файл: панель не прочитает записанное наполовину.
  const vremennyj = `${FAJL}.tmp`;
  fs.writeFileSync(vremennyj, tekst, { mode: 0o644 });
  fs.renameSync(vremennyj, FAJL);
}).catch((e) => {
  console.error(new Date().toISOString(), 'panel-seo:', e.message);
  process.exitCode = 1;
});
