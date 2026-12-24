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

  // «+12%» для узкого столбца таблицы, большой рост — «×14»
  const rost = (n, b) => (!b ? (n ? 'новая' : '—') : n === b ? '0%' : n >= b * 3 ? `×${Math.round(n / b)}` : `${n > b ? '+' : '−'}${Math.round(Math.abs(n - b) / b * 100)}%`);
  // Почти все страницы — калькуляторы: без этого слова названия влезают на телефоне
  const korotko = (t) => { const k = t.replace(/^Калькулятор /, ''); return k.charAt(0).toUpperCase() + k.slice(1); };
  const MALO = 5; // столько показов без кликов — уже повод посмотреть на заголовок страницы

  function plitka(chislo, podpis, poyasnenie) {
    return el('div', { klass: 'pokazatel' }, el('b', {}, chislo), el('span', {}, podpis),
      poyasnenie && el('small', {}, poyasnenie));
  }

  function tablicaZaprosov(zaprosy, skolko) {
    const stroki = zaprosy.slice(0, skolko).map((q) => el('tr', { klass: q.pokazy >= MALO && !q.kliky ? 'nol-klikov' : null },
      el('td', {}, q.tekst), el('td', {}, q.pokazy), el('td', {}, q.kliky), el('td', {}, procent(q.ctr)), el('td', {}, q.mesto)));
    return el('table', { klass: 'prostaya' },
      el('thead', {}, el('tr', {}, ...['Запрос', 'Показы', 'Клики', 'CTR', 'Место'].map((t) => el('th', { scope: 'col' }, t)))),
      el('tbody', {}, ...stroki));
  }

  function tablicaStranic(stranicy) {
    return el('table', { klass: 'prostaya po-stranicam' },
      el('thead', {}, el('tr', {}, ...['Страница', 'Показы', 'Неделя', 'Клики', 'Место'].map((t) => el('th', { scope: 'col' }, t)))),
      el('tbody', {}, ...stranicy.map((s) => el('tr', {}, el('td', {}, korotko(s.nazvanie)), el('td', {}, s.pokazy),
        el('td', {}, rost(s.n7, s.b7)), el('td', {}, s.kliky), el('td', {}, s.mesto)))));
  }

  function blok(m) {
    const { n7, b7, n30, b30 } = m.pokazy;
    const ctr30 = n30.pokazy ? Math.round((n30.kliky / n30.pokazy) * 1000) / 10 : 0;
    const bezKlikov = m.zaprosy.filter((q) => q.pokazy >= MALO && !q.kliky).length;
    const vPoiske = m.stranicy_poisk || [], vsego = m.zaprosy_vsego;
    const period = m.zaprosy_s ? `${denMesyac(m.zaprosy_s)} — ${denMesyac(m.zaprosy_po)}` : `${m.zaprosy_dney || 60} дней`;
    const dinamika = m.indeks.bylo != null ? `было ${m.indeks.bylo} на ${denMesyac(m.indeks.bylo_data)}` : null;

    return el('section', { klass: 'poseshcheniya poisk-blok' },
      el('div', { klass: 'golova' }, el('h2', {}, 'Поиск и CTR'),
        el('span', { klass: 'podpis' }, `Вебмастер, данные по ${denMesyac(m.dannye_po)}`)),
      el('div', { klass: 'pokazateli' },
        plitka(n30.pokazy, 'Показы, 30 дней', sravnenie(n30.pokazy, b30.pokazy, 'к прошлым 30')),
        plitka(n30.kliky, 'Клики, 30 дней', sravnenie(n30.kliky, b30.kliky, 'к прошлым 30')),
        plitka(procent(ctr30), 'CTR, 30 дней', `за 7 дней ${procent(n7.pokazy ? Math.round((n7.kliky / n7.pokazy) * 1000) / 10 : 0)}`),
        plitka(m.indeks.stranic, 'Страниц в поиске', dinamika)),
      vPoiske.length > 0 && el('section', { klass: 'plitka' },
        el('h3', {}, `Страницы в поиске, ${period}`),
        tablicaStranic(vPoiske.slice(0, 10)),
        vPoiske.length > 10 && el('details', { klass: 'po-dnyam' },
          el('summary', {}, `Все страницы: ${vPoiske.length}`), tablicaStranic(vPoiske)),
        el('p', { klass: 'podpis' }, '«Неделя» — показы за последние 7 дней против предыдущих 7.')),
      el('section', { klass: 'plitka' },
        el('h3', {}, `Запросы, ${period}`),
        m.zaprosy.length ? tablicaZaprosov(m.zaprosy, 15) : el('p', { klass: 'podpis' }, 'Пока пусто.'),
        m.zaprosy.length > 15 && el('details', { klass: 'po-dnyam' },
          el('summary', {}, `Ещё запросы: частые и все с кликами, ${m.zaprosy.length}`), tablicaZaprosov(m.zaprosy, m.zaprosy.length)),
        el('p', { klass: 'podpis' },
          (vsego ? `Всего запросов ${vsego.zaprosov}, показов ${vsego.pokazy}, кликов ${vsego.kliky}.` : '')
          + (bezKlikov > 0 ? ` Подсвечены запросы от ${MALO} показов без кликов (${bezKlikov}) — кандидаты на новый заголовок страницы.` : ''))),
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
