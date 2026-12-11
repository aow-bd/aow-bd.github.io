(function () {
  const CURRENT_PATCH_DATE = '2023-01-11';
  const updates = (window.UPDATES || []).slice().sort((a, b) => b.date.localeCompare(a.date));

  const I18N = {
    en: {
      title: 'Chronicles of the Jianghu — Age of Wushu Update Changelog',
      eyebrow: 'Update Changelog',
      pageTitle: 'Chronicles of the Jianghu',
      tagline: 'Every change leaves a mark on the world. Follow the journey, one update at a time.',
      subtitle: 'Fan-compiled notes on the systems, martial arts, events and refinements announced for the game, gathered from the Chinese version.',
      navDiscord: 'Discord',
      navNews: 'Official news',
      searchLabel: 'Search',
      categoryLabel: 'Category',
      placeholder: 'Search updates…',
      allYears: 'All Years',
      allCategories: 'All categories',
      updateSuffix: 'updates',
      empty: 'No updates match these filters.',
      currentPatch: 'Current Patch',
      sourcePrefix: 'Sources: ',
      announcements: 'Jianghu Announcements',
      sourceJoin: ' and ',
      news: 'Jianghu News',
      sourceSuffix: ' on 9y.bfage.com.',
      footerNote: 'Archive coverage: 2022–2026.',
      langLabel: '中文',
      langAria: 'Switch to Chinese',
      notice: 'Official notice',
      details: 'Details',
      keyChanges: 'Key changes',
      categories: {
        major: 'Major Content',
        pvp: 'Gameplay & PvP',
        systems: 'Systems & QoL',
        events: 'Events & Rewards',
        fixes: 'Bug Fixes'
      },
      types: { sect: 'New Sect', zone: 'New Zone', mode: 'New Mode', progression: 'Progression', systems: 'Systems' }
    },
    zh: {
      title: '江湖紀事 — 九陰真經更新紀錄',
      eyebrow: '更新紀錄',
      pageTitle: '江湖紀事',
      tagline: '每一次改動都在江湖留下痕跡，循著足跡走過每段旅程。',
      subtitle: '彙整中國版本公告的系統、武學、活動與調整，整理成繁體中文摘要。',
      navDiscord: 'Discord',
      navNews: '官方消息',
      searchLabel: '搜尋',
      categoryLabel: '分類',
      placeholder: '搜尋更新…',
      allYears: '所有年份',
      allCategories: '所有分類',
      updateSuffix: '則更新',
      empty: '沒有符合條件的更新。',
      currentPatch: '當前版本',
      sourcePrefix: '資料來源：',
      announcements: '江湖公告',
      sourceJoin: '與',
      news: '江湖新聞',
      sourceSuffix: '，皆來自 9y.bfage.com。',
      footerNote: '資料範圍：2022–2026年。',
      langLabel: 'EN',
      langAria: 'Switch to English',
      notice: '官方公告',
      details: '詳細內容',
      keyChanges: '重點異動',
      categories: {
        major: '主要內容',
        pvp: '玩法與對戰',
        systems: '系統與體驗',
        events: '活動與獎勵',
        fixes: '錯誤修正'
      },
      types: { sect: '新門派', zone: '新區域', mode: '新玩法', progression: '進度', systems: '系統' }
    }
  };

  const shared = window.SiteCommon;
  const $ = shared.$;
  const setLabel = shared.setLabel;
  const escapeHtml = shared.escapeHtml;
  const writeStore = shared.writeStore;

  const state = { year: 'all', query: '', category: 'all' };
  let lang = shared.getInitialLang();
  let theme = shared.getInitialTheme();

  function updateThemeButton() {
    shared.updateThemeButton(lang, theme);
  }

  function initTheme() {
    shared.applyTheme(theme);
    $('themeToggle').addEventListener('click', () => {
      theme = theme === 'light' ? 'dark' : 'light';
      shared.applyTheme(theme);
      writeStore('9y-theme', theme);
      updateThemeButton();
    });
  }

  function dateParts(date) {
    const [year, month, day] = date.split('-');
    const m = parseInt(month, 10);
    if (lang === 'zh') return [`${m}月${parseInt(day, 10)}日`, `${year}年`];
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return [`${parseInt(day, 10)} ${names[m - 1]}`, year];
  }

  function categoryFor(update) {
    if (update.type === 'sect' || update.type === 'zone') return 'major';
    if (update.type === 'mode') return 'pvp';
    return 'systems';
  }

  function textFor(update, field) {
    if (lang === 'zh' && update.zh) {
      const value = update.zh[field];
      return value == null ? update[field] : value;
    }
    return update[field];
  }

  function titleFor(update) { return lang === 'zh' ? textFor(update, 'title') : update.titleEn; }
  function changesFor(update) { return textFor(update, 'keyChanges') || []; }

  function updateCategoryOptions() {
    const t = I18N[lang];
    const select = $('categoryFilter');
    const options = [['all', t.allCategories]].concat(
      Object.keys(t.categories).map((key) => [key, t.categories[key]])
    );
    select.innerHTML = options
      .map(([value, label]) => `<option value="${value}">${escapeHtml(label)}</option>`)
      .join('');
    select.value = state.category;
  }

  function applyStaticText() {
    const t = I18N[lang];
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    document.title = t.title;
    $('eyebrow').textContent = t.eyebrow;
    $('pageTitle').textContent = t.pageTitle;
    $('tagline').textContent = t.tagline;
    $('subtitle').textContent = t.subtitle;
    setLabel('navDiscord', t.navDiscord);
    setLabel('navNews', t.navNews);
    $('searchLabel').textContent = t.searchLabel;
    $('categoryLabel').textContent = t.categoryLabel;
    updateCategoryOptions();
    $('searchInput').placeholder = t.placeholder;
    $('emptyState').textContent = t.empty;
    $('sourcePrefix').textContent = t.sourcePrefix;
    $('sourceAnnouncements').textContent = t.announcements;
    $('sourceJoin').textContent = t.sourceJoin;
    $('sourceNews').textContent = t.news;
    $('sourceSuffix').textContent = t.sourceSuffix;
    $('footerNote').textContent = t.footerNote;
    $('langLabel').textContent = t.langLabel;
    setLabel('langToggle', t.langAria);
    const jumpBtn = $('currentPatchJump');
    const jumpLabel = $('currentPatchJumpLabel');
    if (jumpLabel) jumpLabel.textContent = t.currentPatch;
    if (jumpBtn) {
      setLabel('currentPatchJump', t.currentPatch);
      jumpBtn.hidden = !CURRENT_PATCH_DATE;
    }

    const allYearTab = document.querySelector('.year-tab[data-year="all"]');
    if (allYearTab) allYearTab.textContent = t.allYears;
    updateThemeButton();
  }

  function initLang() {
    $('langToggle').addEventListener('click', () => {
      lang = lang === 'en' ? 'zh' : 'en';
      writeStore('9y-lang', lang);
      applyStaticText();
      renderTimeline();
    });
  }

  function setActive(selector, attribute, value) {
    document.querySelectorAll(selector).forEach((node) => {
      const isActive = node.dataset[attribute] === value;
      node.classList.toggle('active', isActive);
      node.setAttribute('aria-pressed', String(isActive));
    });
  }

  function initFilters() {
    const years = Array.from(new Set(updates.map((u) => u.date.slice(0, 4)))).sort().reverse();
    const yearTabs = $('yearTabs');
    ['all', ...years].forEach((year) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'year-tab' + (year === 'all' ? ' active' : '');
      button.dataset.year = year;
      button.setAttribute('aria-pressed', String(year === 'all'));
      button.textContent = year === 'all' ? I18N[lang].allYears : year;
      button.addEventListener('click', () => {
        state.year = year;
        setActive('.year-tab', 'year', year);
        renderTimeline();
      });
      yearTabs.appendChild(button);
    });

    $('searchInput').addEventListener('input', (event) => {
      state.query = event.target.value.trim().toLowerCase();
      renderTimeline();
    });

    $('categoryFilter').addEventListener('change', (event) => {
      state.category = event.target.value;
      renderTimeline();
    });
  }

  function matches(update) {
    if (state.year !== 'all' && !update.date.startsWith(state.year)) return false;
    if (state.category !== 'all' && categoryFor(update) !== state.category) return false;
    if (!state.query) return true;
    const zh = update.zh || {};
    const haystack = [
      update.titleEn, update.summary, (update.keyChanges || []).join(' '), update.sourceNote, update.id,
      zh.title, zh.summary, (zh.keyChanges || []).join(' '), zh.sourceNote,
      I18N[lang].categories[categoryFor(update)], I18N[lang].types[update.type]
    ].join(' ').toLowerCase();
    return haystack.includes(state.query);
  }

  function sourceLinks(update) {
    const links = [`<a href="${escapeHtml(update.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(I18N[lang].notice)} #${escapeHtml(update.id)}</a>`];
    (update.extraSources || []).forEach((source) => {
      const label = lang === 'zh' && source.labelZh ? source.labelZh : source.label;
      links.push(`<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`);
    });
    return links.join('');
  }

  function cardHtml(update) {
    const t = I18N[lang];
    const type = update.type || 'systems';
    const category = categoryFor(update);
    const changes = changesFor(update);
    const [dateTop, dateBottom] = dateParts(update.date);
    const isCurrentPatch = update.date === CURRENT_PATCH_DATE;
    const currentPatchTag = isCurrentPatch
      ? `<span class="current-patch-tag"><span class="current-patch-icon" aria-hidden="true">✦</span><span>${escapeHtml(t.currentPatch)}</span></span>`
      : '';
    return `
      <article class="card"${isCurrentPatch ? ' id="current-patch-card"' : ''} data-date="${escapeHtml(update.date)}">
        <details class="card-details"${isCurrentPatch ? ' id="current-patch-details"' : ''}>
          <summary class="card-summary">
            <div class="card-rail">
              <div class="date-group">
                ${currentPatchTag}
                <time class="date" datetime="${escapeHtml(update.date)}">
                  <span class="date-primary">${escapeHtml(dateTop)}</span>
                  <span class="date-secondary">${escapeHtml(dateBottom)}</span>
                </time>
              </div>
            </div>
            <div class="card-main">
              <div class="card-meta">
                <span>${escapeHtml(t.categories[category])}</span>
                <span class="meta-divider" aria-hidden="true"></span>
                <span>${escapeHtml(t.types[type] || type)}</span>
              </div>
              <h3>${escapeHtml(titleFor(update))}</h3>
              <p class="summary">${escapeHtml(textFor(update, 'summary'))}</p>
            </div>
            <span class="sr-only">${escapeHtml(t.details)}</span>
          </summary>
          <div class="details-body">
            ${changes.length ? `<h4 class="details-heading">${escapeHtml(t.keyChanges)}</h4><ul class="key-changes">${changes.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
            <div class="card-footer">
              <div>${sourceLinks(update)}</div>
              <span class="source-note">${escapeHtml(textFor(update, 'sourceNote'))}</span>
            </div>
          </div>
        </details>
      </article>`;
  }

  function renderTimeline() {
    const filtered = updates.filter(matches);
    const timeline = $('timeline');
    $('emptyState').hidden = filtered.length > 0;
    const resultsStatus = $('resultsStatus');
    if (resultsStatus) resultsStatus.textContent = `${filtered.length} ${I18N[lang].updateSuffix}`;

    if (!filtered.length) {
      timeline.innerHTML = '';
      return;
    }

    const hasActiveFilter = state.year !== 'all' || state.query;
    const years = Array.from(new Set(filtered.map((u) => u.date.slice(0, 4)))).sort().reverse();
    let html = '';

    years.forEach((year) => {
      const yearUpdates = filtered.filter((u) => u.date.startsWith(year));
      html += `
        <details class="year-group" data-year="${escapeHtml(year)}"${hasActiveFilter || year === years[0] ? ' open' : ''}>
          <summary>
            <h2 class="year-title">${escapeHtml(year)}</h2>
            <span class="year-count">${yearUpdates.length} ${escapeHtml(I18N[lang].updateSuffix)}</span>
            <span class="group-chevron" aria-hidden="true"></span>
          </summary>
          <div class="year-body">`;

      yearUpdates.forEach((update) => {
        html += cardHtml(update);
      });

      html += '</div></details>';
    });

    timeline.innerHTML = html;
  }

  function jumpToCurrentPatch() {
    if (!CURRENT_PATCH_DATE) return;
    state.year = 'all';
    state.category = 'all';
    state.query = '';
    const search = $('searchInput');
    const category = $('categoryFilter');
    if (search) search.value = '';
    if (category) category.value = 'all';
    setActive('.year-tab', 'year', 'all');
    renderTimeline();
    const card = document.getElementById('current-patch-card');
    if (card) {
      const yearGroup = card.closest('.year-group');
      if (yearGroup) yearGroup.open = true;
      const details = card.querySelector('.card-details');
      if (details) details.open = true;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('jump-highlight');
      window.setTimeout(() => card.classList.remove('jump-highlight'), 1600);
    }
  }

  initTheme();
  initFilters();
  initLang();
  $('currentPatchJump').addEventListener('click', jumpToCurrentPatch);
  applyStaticText();
  renderTimeline();
})();
