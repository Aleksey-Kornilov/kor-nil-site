// Данные поиска для панели kor-nil.ru/admin/: запросы Вебмастера с CTR и позицией, страницы по
// просмотрам, число страниц в индексе. Ключ Яндекса остаётся на сервере: панель читает готовый
// admin/seo.json, закрытый той же сессией. Только суммы, данных людей нет.
// Запуск: cron раз в день; `--dry` печатает файл, ничего не записывая.
'use strict';
const { fs, path, today, shift, metrika, wm, analitika, sumDays, queryDays, pagePath } = require('./common');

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

  const [poZaprosam, poStranicam, p7, p30, svodka, indeksIstoriya] = await Promise.all([
    analitika('QUERY'),
    analitika('URL'),
    prosmotry(d7, po),
    prosmotry(d30, po),
    wm('/summary'),
    wm(`/search-urls/in-search/history?date_from=${shift(po, -40)}&date_to=${po}`),
  ]);

  const adresy = [...p30.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
  const istoriya = (indeksIstoriya.history || []).filter((p) => p.value > 0);

  // Окно отчёта задаёт сам Яндекс (около двух недель) — берём его границы из данных
  const daty = [...poStranicam.values()].flat().filter((d) => d.shows).map((d) => d.date).sort();
  const s = daty[0], do_ = daty[daty.length - 1];
  if (!s) throw new Error('аналитика запросов пустая');
  const polovina = shift(do_, -6);
  const stroka = (days) => {
    const i = sumDays(days, s, do_);
    return { pokazy: i.shows, kliky: i.clicks, ctr: i.shows ? Math.round((i.clicks / i.shows) * 1000) / 10 : 0,
      mesto: i.shows ? Math.round((i.posW / i.shows) * 10) / 10 : 0 };
  };
  const vse = [...poZaprosam].map(([tekst, days]) => ({ tekst, ...stroka(days) }))
    .filter((q) => q.pokazy).sort((a, b) => b.pokazy - a.pokazy || b.kliky - a.kliky);

  return {
    obnovleno: new Date().toISOString(),
    dannye_po: po,
    zaprosy_s: s, zaprosy_po: do_,
    zaprosy_vsego: { zaprosov: vse.length, pokazy: vse.reduce((n, q) => n + q.pokazy, 0), kliky: vse.reduce((n, q) => n + q.kliky, 0) },
    pokazy: {
      n7: summa(hist.days, d7, po), b7: summa(hist.days, b7, shift(po, -7)),
      n30: summa(hist.days, d30, po), b30: summa(hist.days, b30, shift(po, -30)),
    },
    indeks: {
      stranic: svodka.searchable_pages_count || 0,
      bylo: istoriya.length > 1 ? istoriya[0].value : null,
      bylo_data: istoriya.length > 1 ? istoriya[0].date.slice(0, 10) : null,
    },
    // 50 самых показываемых и все, по которым кликнули: иначе клики по редким запросам не видны
    zaprosy: vse.filter((q, i) => i < 50 || q.kliky),
    stranicy_poisk: [...poStranicam].filter(([adres]) => !SKRYTO.test(adres))
      .map(([adres, days]) => ({ nazvanie: pagePath(adres), adres, ...stroka(days),
        n7: sumDays(days, polovina, do_).shows, b7: sumDays(days, shift(do_, -13), shift(do_, -7)).shows }))
      .filter((x) => x.pokazy).sort((a, b) => b.pokazy - a.pokazy),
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
