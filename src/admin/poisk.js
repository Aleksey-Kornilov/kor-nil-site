// poisk.js — блок «Поиск и CTR» в сводке. Числа берёт из admin/seo.json: файл раз в день пишет
// сервер (scripts/daily-report/panel-seo.js), ключ Яндекса в браузер не попадает.
(function () {
  const { el } = Panel;

  const denMesyac = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const procent = (x) => String(x).replace('.', ',') + ' %';
  const sravnenie = (seichas, bylo, s) => {
    if (!bylo) return seichas ? `${s}: было 0` : `${s}: столько же`;
    if (seichas === bylo) return `${s}: столько же`;
    const p = Math.round(Math.abs(seichas - bylo) / bylo * 100);
    return `${s}: ${seichas > bylo ? '+' : '−'}${p}%`;
  };

  function plitka(chislo, podpis, poyasnenie) {
    return el('div', { klass: 'pokazatel' }, el('b', {}, chislo), el('span', {}, podpis),
      poyasnenie && el('small', {}, poyasnenie));
  }

  function tablicaZaprosov(zaprosy, skolko) {
    const stroki = zaprosy.slice(0, skolko).map((q) => el('tr', { klass: q.pokazy >= 3 && !q.kliky ? 'nol-klikov' : null },
      el('td', {}, q.tekst), el('td', {}, q.pokazy), el('td', {}, q.kliky), el('td', {}, procent(q.ctr)), el('td', {}, q.mesto)));
    return el('table', { klass: 'prostaya' },
      el('thead', {}, el('tr', {}, ...['Запрос', 'Показы', 'Клики', 'CTR', 'Место'].map((t) => el('th', { scope: 'col' }, t)))),
      el('tbody', {}, ...stroki));
  }

  function blok(m) {
    const { n7, b7, n30, b30 } = m.pokazy;
    const ctr30 = n30.pokazy ? Math.round((n30.kliky / n30.pokazy) * 1000) / 10 : 0;
    const bezKlikov = m.zaprosy.filter((q) => q.pokazy >= 3 && !q.kliky).length;
    const dinamika = m.indeks.bylo != null ? `было ${m.indeks.bylo} на ${denMesyac(m.indeks.bylo_data)}` : null;

    return el('section', { klass: 'poseshcheniya poisk-blok' },
      el('div', { klass: 'golova' }, el('h2', {}, 'Поиск и CTR'),
        el('span', { klass: 'podpis' }, `Вебмастер, данные по ${denMesyac(m.dannye_po)}`)),
      el('div', { klass: 'pokazateli' },
        plitka(n30.pokazy, 'Показы, 30 дней', sravnenie(n30.pokazy, b30.pokazy, 'к прошлым 30')),
        plitka(n30.kliky, 'Клики, 30 дней', sravnenie(n30.kliky, b30.kliky, 'к прошлым 30')),
        plitka(procent(ctr30), 'CTR, 30 дней', `за 7 дней ${procent(n7.pokazy ? Math.round((n7.kliky / n7.pokazy) * 1000) / 10 : 0)}`),
        plitka(m.indeks.stranic, 'Страниц в поиске', dinamika)),
      el('section', { klass: 'plitka' },
        el('h3', {}, `Запросы, ${m.zaprosy_dney || 60} дней`),
        m.zaprosy.length ? tablicaZaprosov(m.zaprosy, 15) : el('p', { klass: 'podpis' }, 'Пока пусто.'),
        m.zaprosy.length > 15 && el('details', { klass: 'po-dnyam' },
          el('summary', {}, `Все ${m.zaprosy.length} запросов`), tablicaZaprosov(m.zaprosy, m.zaprosy.length)),
        el('p', { klass: 'podpis' },
          'Яндекс раскладывает показы по запросам с отставанием в пару недель: свежие всплески появятся здесь позже, чем в числах выше.'
          + (bezKlikov > 0 ? ` Подсвечено ${bezKlikov} ${bezKlikov === 1 ? 'запрос' : 'запроса'} с показами без кликов — кандидаты на новый заголовок страницы.` : ''))),
      el('section', { klass: 'plitka' },
        el('h3', {}, 'Что смотрят из поиска и не только'),
        m.stranicy.length
          ? el('table', { klass: 'prostaya' },
            el('thead', {}, el('tr', {}, ...['Страница', '7 дней', '30 дней'].map((t) => el('th', { scope: 'col' }, t)))),
            el('tbody', {}, ...m.stranicy.map((s) => el('tr', {}, el('td', {}, s.nazvanie), el('td', {}, s.d7), el('td', {}, s.d30)))))
          : el('p', { klass: 'podpis' }, 'Пока пусто.')));
  }

  Panel.poisk = async () => {
    try {
      const otvet = await fetch('/admin/seo.json', { credentials: 'same-origin' });
      if (!otvet.ok) throw new Error('нет файла');
      const m = await otvet.json();
      if (!m.pokazy) throw new Error('пустой файл');
      return blok(m);
    } catch {
      return el('p', { klass: 'plitka podpis' }, 'Данные поиска пока недоступны. Они обновляются раз в день.');
    }
  };
})();
