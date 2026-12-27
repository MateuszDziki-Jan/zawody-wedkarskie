/* ==========================================================================
   ZOSW Spławik — UI Rendering Layer (window.ZOSW.UI)
   100% file:// compatible classic script, zero external dependencies
   ========================================================================== */
(function (global) {
  'use strict';

  var ZOSW = (global.ZOSW = global.ZOSW || {});

  var DEFAULT_CATEGORIES = {
    seniorzy: { id: 'seniorzy', name: 'Seniorzy', ageDesc: 'mężczyźni 26–54 lat', maxRod: '13,0 m', groundbait: '20 l', duration: '4 godz.' },
    kobiety: { id: 'kobiety', name: 'Kobiety', ageDesc: 'od 16 lat', maxRod: '11,5 m', groundbait: '20 l', duration: '4 godz.' },
    u25: { id: 'u25', name: 'Młodzież U25', ageDesc: '21–25 lat', maxRod: '13,0 m', groundbait: '20 l', duration: '4 godz.' },
    u20: { id: 'u20', name: 'Juniorzy U20', ageDesc: '16–20 lat', maxRod: '11,5 m', groundbait: '20 l', duration: '4 godz.' },
    u15: { id: 'u15', name: 'Kadeci U15', ageDesc: 'do 15 lat', maxRod: '10,0 m', groundbait: '15 l', duration: '3 godz.' },
    seniorzy55: { id: 'seniorzy55', name: 'Seniorzy 55+', ageDesc: '55–64 lat', maxRod: '11,5 m', groundbait: '20 l', duration: '4 godz.' },
    seniorzy65: { id: 'seniorzy65', name: 'Seniorzy 65+', ageDesc: '65+ lat', maxRod: '11,5 m', groundbait: '20 l', duration: '4 godz.' }
  };

  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toArray(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof Set !== 'undefined' && val instanceof Set) return Array.from(val);
    return [];
  }

  function hasInSetOrArr(col, item) {
    if (!col) return false;
    if (typeof Set !== 'undefined' && col instanceof Set) return col.has(item);
    if (Array.isArray(col)) return col.indexOf(item) !== -1;
    return false;
  }

  function getCategoriesList() {
    var src = (ZOSW.Store && ZOSW.Store.CATEGORIES) || DEFAULT_CATEGORIES;
    var list = [];
    if (Array.isArray(src)) {
      for (var i = 0; i < src.length; i++) {
        list.push(normalizeCategory(src[i].id || src[i].key, src[i]));
      }
      return list;
    }
    var keys = Object.keys(src);
    for (var k = 0; k < keys.length; k++) {
      list.push(normalizeCategory(keys[k], src[keys[k]]));
    }
    return list;
  }

  function normalizeCategory(id, raw) {
    var def = DEFAULT_CATEGORIES[id] || { id: id, name: id, ageDesc: '', maxRod: '13,0 m', groundbait: '20 l', duration: '4 godz.' };
    if (!raw) return def;
    var rod = raw.maxRod || (raw.maxRodMeters !== undefined ? String(raw.maxRodMeters).replace('.', ',') + ' m' : (raw.maxRodLength ? raw.maxRodLength + ' m' : def.maxRod));
    var gb = raw.groundbait || (raw.maxGroundbaitLiters !== undefined ? raw.maxGroundbaitLiters + ' l' : (raw.groundbaitLimitLiters ? raw.groundbaitLimitLiters + ' l' : def.groundbait));
    var dur = raw.duration || (raw.roundDurationHours !== undefined ? raw.roundDurationHours + ' godz.' : (raw.roundHours ? raw.roundHours + ' godz.' : def.duration));
    return {
      id: id,
      name: raw.name || raw.label || def.name,
      ageDesc: raw.ageDescription || raw.ageDesc || raw.ageRange || def.ageDesc,
      maxRod: rod,
      groundbait: gb,
      duration: dur
    };
  }

  function getCategoryInfo(id) {
    var list = getCategoriesList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return normalizeCategory(id, null);
  }

  function formatWeight(grams) {
    var n = Number(grams);
    if (!isFinite(n)) return '0 g';
    return Math.round(n).toLocaleString('pl-PL') + ' g';
  }

  function formatPoints(pts) {
    var n = Number(pts);
    if (!isFinite(n)) return '—';
    return (Math.round(n * 100) / 100).toString().replace('.', ',');
  }

  function formatDateRange(start, end) {
    if (!start && !end) return 'Brak daty';
    if (!end || end === start) return start;
    return start + ' – ' + end;
  }

  function getYearFromDate(dateStr) {
    if (dateStr && /^\d{4}/.test(dateStr)) {
      return parseInt(dateStr.slice(0, 4), 10);
    }
    return new Date().getFullYear();
  }

  function getTeamMap(comp) {
    var map = {};
    var teams = (comp && comp.teams) || [];
    for (var i = 0; i < teams.length; i++) {
      map[teams[i].id] = teams[i];
    }
    return map;
  }

  function getParticipantMap(comp) {
    var map = {};
    var list = (comp && comp.participants) || [];
    for (var i = 0; i < list.length; i++) {
      map[list[i].id] = list[i];
    }
    return map;
  }

  function fullName(p) {
    if (!p) return '—';
    return (p.lastName ? p.lastName + ' ' : '') + (p.firstName || '');
  }

  function shortName(p) {
    if (!p) return '';
    var fn = p.firstName ? p.firstName.charAt(0) + '.' : '';
    return (p.lastName || '') + (fn ? ' ' + fn : '');
  }

  function getSafeLayout(comp) {
    if (!comp) return { sectors: [], pegs: [], totalPegs: 0, privilegedPegs: [] };
    if (ZOSW.Draw && typeof ZOSW.Draw.buildPegLayout === 'function') {
      try {
        return ZOSW.Draw.buildPegLayout(comp);
      } catch (e) {
        // Fallback below
      }
    }
    var sectors = [];
    var pegs = [];
    var cursor = 1;
    var src = comp.sectors || [];
    for (var i = 0; i < src.length; i++) {
      var s = src[i];
      var cnt = Math.max(1, Number(s.pegsCount) || 1);
      var start = cursor;
      var end = cursor + cnt - 1;
      sectors.push({
        letter: s.letter,
        pegsCount: cnt,
        startPeg: start,
        endPeg: end,
        neutralZoneAfter: !!s.neutralZoneAfter,
        subsectors: []
      });
      for (var p = start; p <= end; p++) {
        pegs.push({ peg: p, sector: s.letter, subsector: null, isBalancing: false, isPrivileged: false, privilegedReason: '' });
      }
      cursor = end + 1;
    }
    return { sectors: sectors, pegs: pegs, totalPegs: pegs.length, privilegedPegs: [] };
  }

  function getEntryForParticipant(comp, round, participantId) {
    var rKey = String(round);
    var roundRes = (comp && comp.results && comp.results[rKey]) || {};
    var e = roundRes[participantId];
    if (!e) {
      return {
        validWeightGrams: 0,
        caughtZeroGrams: false,
        undersizedWeightGrams: 0,
        dirtyFishPenalty: false,
        sectorPenaltyPoints: 0,
        status: 'ok',
        notes: ''
      };
    }
    return e;
  }

  /* ========================================================================
     Icons (inline crisp SVG — zero external dependencies)
     ======================================================================== */
  var ICONS = {
    fish: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C5.4 9.5 3.6 9 2 9c1 2 1 4 0 6 1.6 0 3.4-.5 5-1.67"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    scale: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>'
  };

  /* ========================================================================
     Top Header & Navigation
     ======================================================================== */
  function renderTopHeader(state, activeComp, uiState) {
    var comps = (state && state.competitions) || [];
    var optionsHtml = '';
    if (comps.length === 0) {
      optionsHtml = '<option value="">— Brak zawodów —</option>';
    } else {
      for (var i = 0; i < comps.length; i++) {
        var c = comps[i];
        var sel = activeComp && activeComp.id === c.id ? ' selected' : '';
        optionsHtml += '<option value="' + escapeHtml(c.id) + '"' + sel + '>' +
          escapeHtml(c.name || 'Bez nazwy') + (c.date ? ' (' + escapeHtml(c.date) + ')' : '') +
          '</option>';
      }
    }

    var cat = activeComp ? getCategoryInfo(activeComp.category) : null;
    var savedText = uiState.lastSavedAt ? 'Zapisano lokalnie (' + escapeHtml(uiState.lastSavedAt) + ')' : 'Zapis lokalny aktywny';

    var metaHtml = '';
    if (activeComp) {
      metaHtml =
        '<div class="header-meta-strip"><div class="header-meta-inner">' +
          '<div class="meta-chips">' +
            '<span class="meta-chip category-chip">Kategoria: ' + escapeHtml(cat.name) + ' (' + escapeHtml(cat.maxRod) + ', zanęta ' + escapeHtml(cat.groundbait) + ', tura ' + escapeHtml(cat.duration) + ')</span>' +
            (activeComp.location ? '<span class="meta-chip">Łowisko: ' + escapeHtml(activeComp.location) + '</span>' : '') +
            '<span class="meta-chip">Tury: ' + escapeHtml(activeComp.roundsCount || 2) + '</span>' +
            (activeComp.useSubsectors ? '<span class="meta-chip">Podsektory A1/A2</span>' : '') +
            (activeComp.ignoreTeamPrivileged ? '<span class="meta-chip">Tryb kwalifikacji GPP (IX.10)</span>' : '') +
          '</div>' +
          '<div class="save-indicator"><span class="save-dot"></span><span>' + savedText + '</span></div>' +
        '</div></div>';
    } else {
      metaHtml =
        '<div class="header-meta-strip"><div class="header-meta-inner">' +
          '<div class="meta-chips"><span class="meta-chip">ZOSW Część 3 — Dyscyplina spławikowa (wydanie 12.09.2026)</span></div>' +
          '<div class="save-indicator"><span class="save-dot"></span><span>Tryb offline (localStorage)</span></div>' +
        '</div></div>';
    }

    return (
      '<header class="top-header">' +
        '<div class="top-header-inner">' +
          '<div class="brand-block">' +
            '<div class="brand-emblem">' + ICONS.fish + '</div>' +
            '<div>' +
              '<div class="brand-title">ZOSW Spławik PZW</div>' +
              '<div class="brand-subtitle">Organizacja Zawodów Wędkarskich • ZOSW cz. 3 (12.09.2026)</div>' +
            '</div>' +
          '</div>' +
          '<div class="header-controls">' +
            '<div class="comp-selector-wrap">' +
              '<label for="active-comp-select">Zawody:</label>' +
              '<select id="active-comp-select" class="comp-selector" data-action="switch-competition">' + optionsHtml + '</select>' +
            '</div>' +
            '<button type="button" class="btn btn-header-accent btn-sm" data-action="open-new-comp">' + ICONS.plus + ' Nowe zawody</button>' +
            '<button type="button" class="btn btn-header btn-sm" data-action="load-demo">Załaduj przykładowe zawody</button>' +
            '<button type="button" class="btn btn-header btn-sm" data-action="export-backup" title="Eksportuj kopię zapasową JSON">' + ICONS.download + ' Kopia JSON</button>' +
            '<button type="button" class="btn btn-header btn-sm" data-action="trigger-import-backup" title="Importuj kopię zapasową JSON">' + ICONS.upload + ' Wczytaj JSON</button>' +
            '<input type="file" id="backup-file-input" accept=".json,application/json" style="display:none">' +
          '</div>' +
        '</div>' +
        metaHtml +
      '</header>'
    );
  }

  function renderNavigation(comp, uiState) {
    var activeCount = 0;
    var totalPegs = 0;
    var completedDraws = 0;
    if (comp) {
      var parts = comp.participants || [];
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].active !== false && !parts[i].isReserve) activeCount++;
      }
      totalPegs = getSafeLayout(comp).totalPegs;
      var rc = comp.roundsCount || 2;
      for (var r = 1; r <= rc; r++) {
        var d = comp.draws && comp.draws[String(r)];
        if (d && d.pegAssignments && Object.keys(d.pegAssignments).length > 0) completedDraws++;
      }
    }

    var historyCount = (ZOSW.History2026 && Array.isArray(ZOSW.History2026.classifications))
      ? ZOSW.History2026.classifications.length
      : 0;

    var tabs = [
      { id: 'zawody', label: 'Zawody', icon: ICONS.trophy, badge: '' },
      { id: 'uczestnicy', label: 'Uczestnicy i Drużyny', icon: ICONS.users, badge: comp ? String(activeCount) : '' },
      { id: 'sektory', label: 'Sektory i Stanowiska', icon: ICONS.map, badge: comp ? String(totalPegs) : '' },
      { id: 'treningi', label: 'Treningi', icon: ICONS.compass, badge: '' },
      { id: 'losowanie', label: 'Losowanie Tur', icon: ICONS.shuffle, badge: comp ? completedDraws + '/' + (comp.roundsCount || 2) : '' },
      { id: 'wyniki', label: 'Ważenie i Wyniki', icon: ICONS.scale, badge: '' },
      { id: 'przepisy', label: 'Przepisy ZOSW', icon: ICONS.book, badge: '' },
      { id: 'history', label: 'Historia 2026', icon: ICONS.history, badge: historyCount ? String(historyCount) : '' }
    ];

    var html = '<nav class="main-nav" aria-label="Nawigacja główna"><div class="main-nav-inner">';
    for (var t = 0; t < tabs.length; t++) {
      var tab = tabs[t];
      var isActive = uiState.activeTab === tab.id;
      html += '<button type="button" class="nav-tab' + (isActive ? ' active' : '') + '" data-action="switch-tab" data-tab="' + tab.id + '">' +
        tab.icon + '<span>' + escapeHtml(tab.label) + '</span>' +
        (tab.badge ? '<span class="nav-badge">' + escapeHtml(tab.badge) + '</span>' : '') +
        '</button>';
    }
    html += '</div></nav>';
    return html;
  }

  function renderEmptyState() {
    return (
      '<div class="empty-state">' +
        '<div class="empty-state-icon">' + ICONS.fish + '</div>' +
        '<h2>Witaj w systemie ZOSW Spławik PZW</h2>' +
        '<p>Kompleksowe narzędzie offline do prowadzenia zawodów spławikowych Polskiego Związku Wędkarskiego zgodnie z <strong>ZOSW Część 3 (12.09.2026)</strong> — od listy startowej i losowania dwuetapowego ze stanowiskami skrajnymi, po oficjalne karty startowe i protokoły ważenia.</p>' +
        '<div class="btn-group" style="justify-content:center;">' +
          '<button type="button" class="btn btn-teal btn-lg" data-action="load-demo">Załaduj przykładowe zawody (22 zawodników)</button>' +
          '<button type="button" class="btn btn-primary btn-lg" data-action="open-new-comp">' + ICONS.plus + ' Utwórz nowe zawody</button>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     Reusable: Visual Shoreline Map
     ======================================================================== */
  function renderShorelineMap(comp, options) {
    options = options || {};
    var layout = getSafeLayout(comp);
    var extraPriv = comp.extraPrivilegedPegs || [];
    var pegToAngler = options.pegToAngler || null;
    var teamMap = getTeamMap(comp);
    var interactive = !!options.interactive;

    if (!layout.sectors || layout.sectors.length === 0) {
      return '<div class="alert alert-warning">Brak zdefiniowanych sektorów. Dodaj co najmniej 1 sektor.</div>';
    }

    var pegsByNum = {};
    for (var i = 0; i < layout.pegs.length; i++) {
      pegsByNum[layout.pegs[i].peg] = layout.pegs[i];
    }

    var bankHtml = '';
    for (var sIdx = 0; sIdx < layout.sectors.length; sIdx++) {
      var sec = layout.sectors[sIdx];
      var subHtml = '';
      if (comp.useSubsectors && sec.subsectors && sec.subsectors.length > 0) {
        subHtml = '<div class="shore-subsectors-row">';
        for (var sb = 0; sb < sec.subsectors.length; sb++) {
          var sub = sec.subsectors[sb];
          subHtml += '<div class="shore-subsector-bracket">' + escapeHtml(sub.id) +
            ' (' + sub.startPeg + '–' + sub.endPeg + ')' +
            (sub.balancingPeg ? ' • bilans #' + sub.balancingPeg : '') +
            '</div>';
        }
        subHtml += '</div>';
      }

      var pegsHtml = '';
      for (var pegNum = sec.startPeg; pegNum <= sec.endPeg; pegNum++) {
        var pInfo = pegsByNum[pegNum] || { peg: pegNum, sector: sec.letter, isPrivileged: false, isBalancing: false, privilegedReason: '' };
        var isExtra = extraPriv.indexOf(pegNum) !== -1;
        var angler = pegToAngler ? pegToAngler[pegNum] : null;
        var classes = ['peg-tile'];
        if (interactive) classes.push('clickable');
        if (pInfo.isPrivileged) classes.push('is-privileged');
        if (isExtra) classes.push('is-extra-priv');
        if (pInfo.isBalancing) classes.push('is-balancing');
        if (angler) classes.push('is-occupied');

        var titleParts = ['Stanowisko ' + pegNum + ' (Sektor ' + sec.letter + (pInfo.subsector ? ' / ' + pInfo.subsector : '') + ')'];
        if (pInfo.isPrivileged) titleParts.push('★ Uprzywilejowane' + (pInfo.privilegedReason ? ': ' + pInfo.privilegedReason : ''));
        if (pInfo.isBalancing) titleParts.push('⇄ Stanowisko bilansujące podsektor (III.9)');
        if (angler) titleParts.push(fullName(angler) + (angler.teamId && teamMap[angler.teamId] ? ' — ' + teamMap[angler.teamId].name : ' (Indywidualny)'));
        if (interactive) titleParts.push('Kliknij, aby dodać/usunąć dodatkowe stanowisko uprzywilejowane sędziego');

        var tag = interactive ? 'button' : 'div';
        var extraAttrs = interactive ? ' type="button" data-action="toggle-extra-priv" data-peg="' + pegNum + '"' : '';

        pegsHtml += '<' + tag + ' class="' + classes.join(' ') + '"' + extraAttrs + ' title="' + escapeHtml(titleParts.join(' | ')) + '">' +
          (pInfo.isPrivileged ? '<span class="peg-tile-star">★</span>' : '') +
          '<span class="peg-tile-num">' + pegNum + '</span>' +
          (pInfo.subsector ? '<span class="peg-tile-sub">' + escapeHtml(pInfo.subsector) + (pInfo.isBalancing ? ' ⇄' : '') + '</span>' : '') +
          (angler ? '<span class="peg-tile-angler">' + escapeHtml(shortName(angler)) + '</span>' : '') +
          (angler && angler.teamId && teamMap[angler.teamId] ? '<span class="peg-tile-team">' + escapeHtml(teamMap[angler.teamId].name) + '</span>' : '') +
        '</' + tag + '>';
      }

      bankHtml +=
        '<div class="shore-sector">' +
          '<div class="shore-sector-head">' +
            '<span class="shore-sector-name">Sektor ' + escapeHtml(sec.letter) + '</span>' +
            '<span class="shore-sector-range">' + sec.startPeg + '–' + sec.endPeg + ' (' + sec.pegsCount + ')</span>' +
          '</div>' +
          subHtml +
          '<div class="shore-pegs-row">' + pegsHtml + '</div>' +
        '</div>';

      if (sec.neutralZoneAfter && sIdx < layout.sectors.length - 1) {
        bankHtml += '<div class="shore-neutral" title="Strefa neutralna między sektorami (ZOSW IX.6) — oba przyległe stanowiska stają się uprzywilejowane">Strefa neutralna</div>';
      }
    }

    return (
      '<div class="shoreline-wrapper">' +
        '<div class="shoreline-water">' +
          '<span>〰〰 Linia brzegowa łowiska (' + escapeHtml(comp.location || 'Łowisko') + ') 〰〰</span>' +
          '<span class="mono">Stanowiska 1–' + layout.totalPegs + ' • Uprzywilejowanych ★: ' + toArray(layout.privilegedPegs).length + '</span>' +
        '</div>' +
        '<div class="shoreline-bank">' + bankHtml + '</div>' +
        '<div class="shoreline-legend">' +
          '<span class="legend-item"><span class="legend-swatch priv">★</span> Stanowisko uprzywilejowane z urzędu (skrajne / przy strefie neutralnej, IX.6)</span>' +
          '<span class="legend-item"><span class="legend-swatch extra">★</span> Dodatkowe uprzywilejowane wskazane przez Sędziego Głównego</span>' +
          (comp.useSubsectors ? '<span class="legend-item"><span class="legend-swatch bal">⇄</span> Zawodnik bilansujący podsektor nieparzysty (III.9)</span>' : '') +
          (interactive ? '<span class="legend-item text-muted">Kliknij stanowisko, aby włączyć/wyłączyć status dodatkowego uprzywilejowanego.</span>' : '') +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     TAB 1: Zawody (Competitions & Settings)
     ======================================================================== */
  function renderTabCompetitions(state, comp) {
    var parts = comp.participants || [];
    var activeNonReserve = 0;
    var confirmedCount = 0;
    var reserveCount = 0;
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].active === false) continue;
      if (parts[i].isReserve) {
        reserveCount++;
      } else {
        activeNonReserve++;
        if (parts[i].confirmed !== false) confirmedCount++;
      }
    }
    var layout = getSafeLayout(comp);
    var completedDraws = 0;
    var rc = comp.roundsCount || 2;
    for (var r = 1; r <= rc; r++) {
      var d = comp.draws && comp.draws[String(r)];
      if (d && d.pegAssignments && Object.keys(d.pegAssignments).length > 0) completedDraws++;
    }

    var categories = getCategoriesList();
    var catOptions = '';
    for (var c = 0; c < categories.length; c++) {
      var cat = categories[c];
      catOptions += '<option value="' + escapeHtml(cat.id) + '"' + (comp.category === cat.id ? ' selected' : '') + '>' +
        escapeHtml(cat.name) + ' — ' + escapeHtml(cat.ageDesc) + ' (wędzisko ' + escapeHtml(cat.maxRod) + ', zanęta ' + escapeHtml(cat.groundbait) + ', ' + escapeHtml(cat.duration) + ')' +
        '</option>';
    }

    var comps = (state && state.competitions) || [];
    var compListHtml = '';
    for (var ci = 0; ci < comps.length; ci++) {
      var item = comps[ci];
      var isCurrent = item.id === comp.id;
      var iCat = getCategoryInfo(item.category);
      compListHtml +=
        '<tr' + (isCurrent ? ' style="background:#f0f9ff"' : '') + '>' +
          '<td><strong>' + escapeHtml(item.name) + '</strong>' + (isCurrent ? ' <span class="badge badge-sky">Aktywne</span>' : '') + '</td>' +
          '<td class="mono">' + escapeHtml(formatDateRange(item.date, item.endDate)) + '</td>' +
          '<td>' + escapeHtml(item.location || '—') + '</td>' +
          '<td><span class="badge badge-teal">' + escapeHtml(iCat.name) + '</span></td>' +
          '<td class="num">' + ((item.participants || []).filter(function (p) { return p.active !== false; }).length) + '</td>' +
          '<td class="text-right">' +
            '<div class="btn-group">' +
              (!isCurrent ? '<button type="button" class="btn btn-outline btn-xs" data-action="select-competition" data-id="' + escapeHtml(item.id) + '">Otwórz</button>' : '') +
              '<button type="button" class="btn btn-danger-soft btn-xs" data-action="delete-competition" data-id="' + escapeHtml(item.id) + '">Usuń</button>' +
            '</div>' +
          '</td>' +
        '</tr>';
    }

    return (
      '<div class="kpi-grid">' +
        '<div class="kpi-card"><div class="kpi-label">Aktywni zawodnicy</div><div class="kpi-value">' + activeNonReserve + '</div><div class="kpi-detail">Rezerwowi: ' + reserveCount + ' • Wypisani: ' + (parts.length - activeNonReserve - reserveCount) + '</div></div>' +
        '<div class="kpi-card kpi-green"><div class="kpi-label">Potwierdzona obecność</div><div class="kpi-value">' + confirmedCount + ' / ' + activeNonReserve + '</div><div class="kpi-detail">Gotowi do losowania</div></div>' +
        '<div class="kpi-card kpi-teal"><div class="kpi-label">Drużyny</div><div class="kpi-value">' + ((comp.teams || []).length) + '</div><div class="kpi-detail">Limit III.7: maks. 1 w sektorze</div></div>' +
        '<div class="kpi-card kpi-gold"><div class="kpi-label">Sektory / Stanowiska</div><div class="kpi-value">' + layout.sectors.length + ' / ' + layout.totalPegs + '</div><div class="kpi-detail">Uprzywilejowane ★: ' + toArray(layout.privilegedPegs).length + '</div></div>' +
        '<div class="kpi-card kpi-navy"><div class="kpi-label">Rozlosowane tury</div><div class="kpi-value">' + completedDraws + ' / ' + rc + '</div><div class="kpi-detail">Treningi: ' + (comp.training && comp.training.day1 ? 'D1 ✓' : 'D1 —') + ' / ' + (comp.training && comp.training.day2 ? 'D2 ✓' : 'D2 —') + '</div></div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">Ustawienia aktywnych zawodów</h2><p class="card-subtitle">Parametry organizacyjne i reguły losowania ZOSW Część 3</p></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="open-new-comp">' + ICONS.plus + ' Nowe zawody</button>' +
        '</div>' +
        '<div class="card-body">' +
          '<form id="comp-settings-form" data-form="save-comp-settings">' +
            '<div class="form-grid">' +
              '<div class="form-group span-2"><label for="comp-name">Nazwa zawodów *</label><input id="comp-name" name="name" class="form-control" required value="' + escapeHtml(comp.name) + '"></div>' +
              '<div class="form-group"><label for="comp-date">Data rozpoczęcia *</label><input id="comp-date" name="date" type="date" class="form-control" value="' + escapeHtml(comp.date || '') + '"></div>' +
              '<div class="form-group"><label for="comp-endDate">Data zakończenia</label><input id="comp-endDate" name="endDate" type="date" class="form-control" value="' + escapeHtml(comp.endDate || '') + '"></div>' +
              '<div class="form-group"><label for="comp-location">Łowisko / Miejsce</label><input id="comp-location" name="location" class="form-control" value="' + escapeHtml(comp.location || '') + '" placeholder="np. Kanał Żerański, Zalew Zemborzycki"></div>' +
              '<div class="form-group"><label for="comp-organizer">Organizator</label><input id="comp-organizer" name="organizer" class="form-control" value="' + escapeHtml(comp.organizer || '') + '" placeholder="np. OKS PZW / Koło PZW"></div>' +
              '<div class="form-group"><label for="comp-district">Okręg PZW</label><input id="comp-district" name="district" class="form-control" value="' + escapeHtml(comp.district || '') + '" placeholder="np. Okręg Mazowiecki PZW"></div>' +
              '<div class="form-group"><label for="comp-rounds">Liczba tur</label>' +
                '<select id="comp-rounds" name="roundsCount" class="form-control">' +
                  '<option value="1"' + ((comp.roundsCount || 2) == 1 ? ' selected' : '') + '>1 tura (jednodniowe)</option>' +
                  '<option value="2"' + ((comp.roundsCount || 2) == 2 ? ' selected' : '') + '>2 tury (dwudniowe)</option>' +
                  '<option value="3"' + ((comp.roundsCount || 2) == 3 ? ' selected' : '') + '>3 tury (trzydniowe / GPP)</option>' +
                '</select>' +
              '</div>' +
              '<div class="form-group span-2"><label for="comp-category">Kategoria wiekowa ZOSW (Rozdz. I pkt 5–7)</label>' +
                '<select id="comp-category" name="category" class="form-control">' + catOptions + '</select>' +
              '</div>' +
            '</div>' +

            '<div class="toggle-list">' +
              '<label class="toggle-item">' +
                '<input type="checkbox" name="useSubsectors"' + (comp.useSubsectors ? ' checked' : '') + '>' +
                '<span><span class="toggle-title">Podsektory A1 / A2 (ZOSW III.8–9)</span><span class="toggle-desc">Dzieli sektory na dwa podsektory; przy nieparzystej liczbie stanowisk automatycznie stosuje zawodnika bilansującego.</span></span>' +
              '</label>' +
              '<label class="toggle-item">' +
                '<input type="checkbox" name="ignoreTeamPrivileged"' + (comp.ignoreTeamPrivileged ? ' checked' : '') + '>' +
                '<span><span class="toggle-title">Tryb kwalifikacji GPP (ZOSW IX.10)</span><span class="toggle-desc">Wyłącza blokadę stanowisk uprzywilejowanych na poziomie drużyny (obowiązuje wyłącznie blokada indywidualna).</span></span>' +
              '</label>' +
              '<label class="toggle-item">' +
                '<input type="checkbox" name="avoidSameSector"' + (comp.avoidSameSector ? ' checked' : '') + '>' +
                '<span><span class="toggle-title">Unikaj powtórki sektora w kolejnej turze</span><span class="toggle-desc">Opcjonalna preferencja (domyślnie wyłączona zgodnie z IX.2 — zawodnik może wylosować ten sam sektor).</span></span>' +
              '</label>' +
              '<label class="toggle-item">' +
                '<input type="checkbox" name="forbidSamePeg"' + (comp.forbidSamePeg !== false ? ' checked' : '') + '>' +
                '<span><span class="toggle-title">Zakaz powtórki stanowiska na Dzień 2+</span><span class="toggle-desc">Gwarantuje, że żaden zawodnik nie wylosuje tego samego numeru stanowiska w kolejnej turze.</span></span>' +
              '</label>' +
            '</div>' +

            '<div class="mt-16">' +
              '<button type="submit" class="btn btn-primary">Zapisz ustawienia zawodów</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header"><h2 class="card-title">Wszystkie zapisane zawody (' + comps.length + ')</h2></div>' +
        '<div class="table-wrap">' +
          '<table class="data-table">' +
            '<thead><tr><th>Nazwa zawodów</th><th>Termin</th><th>Łowisko</th><th>Kategoria</th><th>Zawodnicy</th><th class="text-right">Akcje</th></tr></thead>' +
            '<tbody>' + compListHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     TAB 2: Uczestnicy i Drużyny
     ======================================================================== */
  function renderTabParticipants(comp, uiState) {
    var teams = comp.teams || [];
    var participants = comp.participants || [];
    var teamMap = getTeamMap(comp);
    var sectorsCount = (comp.sectors || []).length || 1;
    var startYear = getYearFromDate(comp.date);

    // Count active non-reserve members per team
    var teamCounts = {};
    var teamReserves = {};
    for (var i = 0; i < participants.length; i++) {
      var p = participants[i];
      if (p.active === false || !p.teamId) continue;
      if (p.isReserve) {
        teamReserves[p.teamId] = (teamReserves[p.teamId] || 0) + 1;
      } else {
        teamCounts[p.teamId] = (teamCounts[p.teamId] || 0) + 1;
      }
    }

    var teamItemsHtml = '';
    if (teams.length === 0) {
      teamItemsHtml = '<div class="alert alert-info">Brak zdefiniowanych drużyn. Zawody mogą odbywać się indywidualnie lub dodaj drużyny powyżej.</div>';
    } else {
      for (var t = 0; t < teams.length; t++) {
        var tm = teams[t];
        var cnt = teamCounts[tm.id] || 0;
        var resCnt = teamReserves[tm.id] || 0;
        var overLimit = cnt > sectorsCount;
        teamItemsHtml +=
          '<div class="team-item' + (overLimit ? ' team-warn' : '') + '">' +
            '<div class="team-item-head">' +
              '<div>' +
                '<div class="team-item-name">' + escapeHtml(tm.name) + '</div>' +
                '<div class="text-muted" style="font-size:12px;">' +
                  (tm.club ? escapeHtml(tm.club) : 'Bez nazwy klubu') +
                  (tm.captain ? ' • Kapitan: ' + escapeHtml(tm.captain) : '') +
                '</div>' +
              '</div>' +
              '<span class="badge ' + (overLimit ? 'badge-red' : 'badge-teal') + '">' + cnt + ' / ' + sectorsCount + ' sek.' + (resCnt ? ' (+' + resCnt + ' rez.)' : '') + '</span>' +
            '</div>' +
            (overLimit ? '<div class="text-danger" style="font-size:12px;font-weight:600;">⚠ ZOSW III.7: Więcej zawodników (' + cnt + ') niż sektorów (' + sectorsCount + ')! W jednym sektorze może startować maks. 1 zawodnik z drużyny.</div>' : '') +
            '<div class="btn-group">' +
              '<button type="button" class="btn btn-outline btn-xs" data-action="open-edit-team" data-id="' + escapeHtml(tm.id) + '">Edytuj</button>' +
              '<button type="button" class="btn btn-danger-soft btn-xs" data-action="delete-team" data-id="' + escapeHtml(tm.id) + '">Usuń</button>' +
            '</div>' +
          '</div>';
      }
    }

    // Team options for add participant form
    var teamOpts = '<option value="">— Indywidualny (bez drużyny) —</option>';
    for (var to = 0; to < teams.length; to++) {
      teamOpts += '<option value="' + escapeHtml(teams[to].id) + '">' + escapeHtml(teams[to].name) + '</option>';
    }

    // Filter participants
    var filterMode = uiState.participantFilter || 'all';
    var searchQ = (uiState.participantSearch || '').trim().toLowerCase();
    var filtered = [];
    for (var pi = 0; pi < participants.length; pi++) {
      var pr = participants[pi];
      var isAct = pr.active !== false;
      var isConf = pr.confirmed !== false;
      if (filterMode === 'active' && !isAct) continue;
      if (filterMode === 'inactive' && isAct) continue;
      if (filterMode === 'confirmed' && !(isAct && isConf)) continue;
      if (filterMode === 'individual' && pr.teamId) continue;
      if (searchQ) {
        var teamName = pr.teamId && teamMap[pr.teamId] ? teamMap[pr.teamId].name : '';
        var hay = (pr.firstName + ' ' + pr.lastName + ' ' + (pr.club || '') + ' ' + (pr.cardNumber || '') + ' ' + teamName).toLowerCase();
        if (hay.indexOf(searchQ) === -1) continue;
      }
      filtered.push(pr);
    }

    var rowsHtml = '';
    if (filtered.length === 0) {
      rowsHtml = '<tr><td colspan="7" class="text-center text-muted" style="padding:24px;">Brak uczestników spełniających kryteria filtrowania.</td></tr>';
    } else {
      for (var fi = 0; fi < filtered.length; fi++) {
        var u = filtered[fi];
        var active = u.active !== false;
        var confirmed = u.confirmed !== false;
        var tObj = u.teamId ? teamMap[u.teamId] : null;
        var ageCheck = null;
        if (u.birthYear && ZOSW.Store && typeof ZOSW.Store.validateAgeForCategory === 'function') {
          ageCheck = ZOSW.Store.validateAgeForCategory(Number(u.birthYear), startYear, comp.category);
        }
        rowsHtml +=
          '<tr class="' + (!active ? 'row-inactive' : '') + '">' +
            '<td class="text-center">' +
              '<input type="checkbox" data-action="toggle-confirmed" data-id="' + escapeHtml(u.id) + '"' + (confirmed ? ' checked' : '') + (!active ? ' disabled' : '') + ' title="Potwierdzenie obecności przed losowaniem">' +
            '</td>' +
            '<td>' +
              '<strong>' + escapeHtml(fullName(u)) + '</strong>' +
              (u.isReserve ? ' <span class="badge badge-gold">Rezerwowy</span>' : '') +
              (!active ? ' <span class="badge badge-slate">Wypisany</span>' : '') +
              '<div class="text-muted" style="font-size:11.5px;">' +
                (u.cardNumber ? 'Leg. ' + escapeHtml(u.cardNumber) : '') +
                (u.club ? (u.cardNumber ? ' • ' : '') + escapeHtml(u.club) : '') +
              '</div>' +
            '</td>' +
            '<td>' + (tObj ? '<span class="badge badge-sky">' + escapeHtml(tObj.name) + '</span>' : '<span class="text-muted">Indywidualny</span>') + '</td>' +
            '<td class="mono">' +
              (u.birthYear ? escapeHtml(u.birthYear) : '—') +
              (ageCheck ? ' <span class="badge ' + (ageCheck.ok ? 'badge-green' : 'badge-red') + '" title="' + escapeHtml(ageCheck.message || '') + '">' + (ageCheck.age !== undefined ? ageCheck.age + ' l.' : (ageCheck.ok ? 'OK' : '!')) + '</span>' : '') +
            '</td>' +
            '<td>' +
              (active
                ? (confirmed ? '<span class="badge badge-green">Potwierdzony</span>' : '<span class="badge badge-gold">Niepotwierdzony</span>')
                : '<span class="badge badge-slate">Wypisany</span>') +
            '</td>' +
            '<td class="text-right">' +
              '<div class="btn-group">' +
                '<button type="button" class="btn btn-outline btn-xs" data-action="open-edit-participant" data-id="' + escapeHtml(u.id) + '">Edytuj</button>' +
                (active
                  ? '<button type="button" class="btn btn-outline btn-xs" data-action="unregister-participant" data-id="' + escapeHtml(u.id) + '">Wypisz</button>'
                  : '<button type="button" class="btn btn-success-soft btn-xs" data-action="restore-participant" data-id="' + escapeHtml(u.id) + '">Przywróć</button>') +
                '<button type="button" class="btn btn-danger-soft btn-xs" data-action="delete-participant" data-id="' + escapeHtml(u.id) + '">Usuń</button>' +
              '</div>' +
            '</td>' +
          '</tr>';
      }
    }

    // Reserve substitutions panel (ZOSW II.17-20)
    var subs = comp.substitutions || [];
    var pMap = getParticipantMap(comp);
    var subsRows = '';
    if (subs.length === 0) {
      subsRows = '<tr><td colspan="5" class="text-center text-muted">Brak zarejestrowanych zastępstw zawodników rezerwowych.</td></tr>';
    } else {
      for (var si = 0; si < subs.length; si++) {
        var sub = subs[si];
        var outP = pMap[sub.outParticipantId];
        var inP = pMap[sub.inParticipantId];
        subsRows +=
          '<tr>' +
            '<td class="mono">Tura ' + escapeHtml(sub.round) + '</td>' +
            '<td>' + escapeHtml(outP ? fullName(outP) : sub.outParticipantId) + '</td>' +
            '<td><strong>' + escapeHtml(inP ? fullName(inP) : sub.inParticipantId) + '</strong></td>' +
            '<td>' + (sub.duringRound ? '<span class="badge badge-gold">W trakcie tury (II.19)</span>' : '<span class="badge badge-sky">Przed turą (II.17)</span>') + (sub.note ? ' <span class="text-muted">' + escapeHtml(sub.note) + '</span>' : '') + '</td>' +
            '<td class="text-right"><button type="button" class="btn btn-danger-soft btn-xs" data-action="delete-substitution" data-index="' + si + '">Usuń</button></td>' +
          '</tr>';
      }
    }

    return (
      '<div class="grid-sidebar">' +
        '<div>' +
          '<div class="card">' +
            '<div class="card-header"><h2 class="card-title">Drużyny (' + teams.length + ')</h2></div>' +
            '<div class="card-body">' +
              '<form data-form="add-team" class="mb-16">' +
                '<div class="form-group mb-12"><label for="team-name">Nazwa drużyny *</label><input id="team-name" name="name" class="form-control form-control-sm" required placeholder="np. PZW Wisła I"></div>' +
                '<div class="form-grid" style="grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">' +
                  '<div class="form-group"><label for="team-club">Koło / Klub</label><input id="team-club" name="club" class="form-control form-control-sm" placeholder="np. Koło nr 12"></div>' +
                  '<div class="form-group"><label for="team-captain">Kapitan</label><input id="team-captain" name="captain" class="form-control form-control-sm" placeholder="Imię i nazwisko"></div>' +
                '</div>' +
                '<button type="submit" class="btn btn-teal btn-sm" style="width:100%;">' + ICONS.plus + ' Dodaj drużynę</button>' +
              '</form>' +
              '<div class="team-list">' + teamItemsHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div class="card">' +
            '<div class="card-header">' +
              '<div><h2 class="card-title">Szybkie dodawanie uczestnika</h2><p class="card-subtitle">Z automatyczną weryfikacją wieku dla kategorii ' + escapeHtml(getCategoryInfo(comp.category).name) + ' (rok ' + startYear + ')</p></div>' +
              '<button type="button" class="btn btn-outline btn-sm" data-action="open-csv-import">' + ICONS.upload + ' Import CSV</button>' +
            '</div>' +
            '<div class="card-body">' +
              '<form id="add-participant-form" data-form="add-participant">' +
                '<div class="form-grid">' +
                  '<div class="form-group"><label for="p-firstName">Imię *</label><input id="p-firstName" name="firstName" class="form-control form-control-sm" required placeholder="Jan"></div>' +
                  '<div class="form-group"><label for="p-lastName">Nazwisko *</label><input id="p-lastName" name="lastName" class="form-control form-control-sm" required placeholder="Kowalski"></div>' +
                  '<div class="form-group"><label for="p-teamId">Drużyna</label><select id="p-teamId" name="teamId" class="form-control form-control-sm">' + teamOpts + '</select></div>' +
                  '<div class="form-group"><label for="p-birthYear">Rok urodzenia</label><input id="p-birthYear" name="birthYear" type="number" min="1920" max="2025" class="form-control form-control-sm" placeholder="np. 1988" data-action="live-age-check"><span id="live-age-feedback" class="form-hint"></span></div>' +
                  '<div class="form-group"><label for="p-cardNumber">Nr legitymacji PZW</label><input id="p-cardNumber" name="cardNumber" class="form-control form-control-sm" placeholder="np. PZW-12345"></div>' +
                  '<div class="form-group"><label for="p-club">Koło / Klub</label><input id="p-club" name="club" class="form-control form-control-sm" placeholder="np. Koło nr 1 Warszawa"></div>' +
                '</div>' +
                '<div class="toolbar mt-12 mb-0">' +
                  '<label style="display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:600;cursor:pointer;">' +
                    '<input type="checkbox" name="isReserve" style="width:15px;height:15px;"> Zawodnik rezerwowy (ZOSW II.17)' +
                  '</label>' +
                  '<button type="submit" class="btn btn-primary btn-sm">' + ICONS.plus + ' Dodaj uczestnika</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header">' +
              '<h2 class="card-title">Lista startowa (' + filtered.length + ' / ' + participants.length + ')</h2>' +
              '<div class="btn-group">' +
                '<button type="button" class="btn btn-success-soft btn-sm" data-action="confirm-all-active">✓ Potwierdź wszystkich aktywnych</button>' +
              '</div>' +
            '</div>' +
            '<div class="card-body">' +
              '<div class="toolbar">' +
                '<div class="subtabs">' +
                  renderFilterBtn('all', 'Wszyscy', filterMode) +
                  renderFilterBtn('active', 'Aktywni', filterMode) +
                  renderFilterBtn('confirmed', 'Potwierdzeni', filterMode) +
                  renderFilterBtn('inactive', 'Wypisani', filterMode) +
                  renderFilterBtn('individual', 'Bez drużyny', filterMode) +
                '</div>' +
                '<input type="search" id="participant-search-input" class="form-control form-control-sm" style="max-width:240px;" placeholder="Szukaj nazwiska, klubu, drużyny…" value="' + escapeHtml(uiState.participantSearch || '') + '" data-action="search-participants">' +
              '</div>' +
              '<div class="table-wrap">' +
                '<table class="data-table">' +
                  '<thead><tr><th class="text-center" style="width:44px;" title="Potwierdzenie obecności">Obec.</th><th>Zawodnik</th><th>Drużyna</th><th>Rocznik / Wiek</th><th>Status</th><th class="text-right">Akcje</th></tr></thead>' +
                  '<tbody>' + rowsHtml + '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header">' +
              '<div><h2 class="card-title">Zastępstwa zawodników rezerwowych (ZOSW II.17–20)</h2><p class="card-subtitle">Wprowadzenie rezerwowego przed turą lub w jej trakcie</p></div>' +
              '<button type="button" class="btn btn-outline btn-sm" data-action="open-substitution">' + ICONS.plus + ' Dodaj zastępstwo</button>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="data-table">' +
                '<thead><tr><th>Tura</th><th>Zastępowany zawodnik</th><th>Zawodnik rezerwowy</th><th>Tryb i uwagi</th><th class="text-right">Akcja</th></tr></thead>' +
                '<tbody>' + subsRows + '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderFilterBtn(val, label, current) {
    return '<button type="button" class="subtab-btn' + (current === val ? ' active' : '') + '" data-action="filter-participants" data-filter="' + val + '">' + escapeHtml(label) + '</button>';
  }

  /* ========================================================================
     TAB 3: Sektory i Stanowiska
     ======================================================================== */
  function renderTabSectors(comp) {
    var sectors = comp.sectors || [];
    var layout = getSafeLayout(comp);
    var extraPriv = comp.extraPrivilegedPegs || [];

    var sectorRowsHtml = '';
    for (var i = 0; i < sectors.length; i++) {
      var s = sectors[i];
      var lSec = layout.sectors[i] || { startPeg: '—', endPeg: '—' };
      var isLast = i === sectors.length - 1;
      sectorRowsHtml +=
        '<tr>' +
          '<td><span class="sector-pill">Sektor ' + escapeHtml(s.letter) + '</span></td>' +
          '<td class="mono">' + lSec.startPeg + ' – ' + lSec.endPeg + '</td>' +
          '<td>' +
            '<input type="number" min="1" max="60" class="form-control form-control-sm mono" style="width:90px;" value="' + (Number(s.pegsCount) || 1) + '" data-action="sector-pegs-change" data-index="' + i + '">' +
          '</td>' +
          '<td>' +
            (!isLast
              ? '<label style="display:inline-flex;align-items:center;gap:7px;cursor:pointer;font-size:13px;">' +
                  '<input type="checkbox" data-action="sector-neutral-toggle" data-index="' + i + '"' + (s.neutralZoneAfter ? ' checked' : '') + '> Strefa neutralna po sektorze ' + escapeHtml(s.letter) +
                '</label>'
              : '<span class="text-muted">Ostatni sektor na trasie</span>') +
          '</td>' +
          '<td>' +
            (comp.useSubsectors && lSec.subsectors && lSec.subsectors.length
              ? lSec.subsectors.map(function (sb) { return '<span class="badge badge-teal">' + escapeHtml(sb.id) + ': ' + sb.startPeg + '–' + sb.endPeg + '</span>'; }).join(' ')
              : '<span class="text-muted">Wyłączone</span>') +
          '</td>' +
        '</tr>';
    }

    var activeEligible = (comp.participants || []).filter(function (p) { return p.active !== false && !p.isReserve; }).length;
    var capacityAlert = '';
    if (activeEligible > layout.totalPegs) {
      capacityAlert = '<div class="alert alert-danger mb-16"><strong>Uwaga:</strong> Liczba aktywnych zawodników (' + activeEligible + ') przekracza liczbę stanowisk (' + layout.totalPegs + '). Zwiększ liczbę sektorów lub stanowisk!</div>';
    }

    return (
      capacityAlert +
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">Konfiguracja sektorów przed zawodami</h2><p class="card-subtitle">ZOSW V.20–21 (ciągła numeracja 1–' + layout.totalPegs + ') oraz IX.6 (stanowiska uprzywilejowane)</p></div>' +
          '<div class="btn-group">' +
            '<label style="font-size:12.5px;font-weight:600;color:#334155;">Liczba sektorów:</label>' +
            '<select class="form-control form-control-sm" style="width:85px;" data-action="sector-count-change">' +
              renderNumberOptions(1, 12, sectors.length) +
            '</select>' +
            '<input type="number" id="uniform-pegs-input" min="1" max="50" value="' + (sectors[0] ? sectors[0].pegsCount : 8) + '" class="form-control form-control-sm mono" style="width:72px;" title="Jednakowa liczba stanowisk w każdym sektorze">' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="apply-uniform-pegs">Ustaw równo dla wszystkich</button>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="data-table">' +
            '<thead><tr><th>Sektor</th><th>Zakres stanowisk</th><th>Liczba stanowisk</th><th>Strefa neutralna (IX.6)</th><th>Podsektory</th></tr></thead>' +
            '<tbody>' + sectorRowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">Interaktywna mapa linii brzegowej</h2><p class="card-subtitle">Kliknij dowolne stanowisko, aby dodać lub usunąć dodatkowe stanowisko uprzywilejowane (★) wyznaczone przez Sędziego Głównego</p></div>' +
          '<div class="btn-group">' +
            '<span class="badge badge-gold">★ Łącznie uprzywilejowanych: ' + toArray(layout.privilegedPegs).length + '</span>' +
            (extraPriv.length > 0 ? '<button type="button" class="btn btn-outline btn-xs" data-action="clear-extra-priv">Wyczyść dodatkowe (' + extraPriv.length + ')</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="card-body">' +
          renderShorelineMap(comp, { interactive: true }) +
        '</div>' +
      '</div>'
    );
  }

  function renderNumberOptions(min, max, selected) {
    var html = '';
    for (var i = min; i <= max; i++) {
      html += '<option value="' + i + '"' + (i === selected ? ' selected' : '') + '>' + i + '</option>';
    }
    return html;
  }

  /* ========================================================================
     TAB 4: Treningi (ZOSW VIII.7-13)
     ======================================================================== */
  function renderTabTraining(comp) {
    var training = comp.training || {};
    var day1 = training.day1 || null;
    var day2 = training.day2 || null;

    return (
      '<div class="alert alert-info mb-16">' +
        '<div><strong>Zasady losowania treningów (ZOSW VIII.7–10):</strong> Zawodnicy jednej drużyny trenują wspólnie w jednym sektorze. W 2. dniu treningu (obowiązkowym) każda drużyna oraz każdy zawodnik indywidualny otrzymuje <strong>inny sektor niż w 1. dniu treningu</strong>.</div>' +
      '</div>' +

      '<div class="grid-2">' +
        renderTrainingCard(comp, 1, 'Dzień 1 — Trening nieobowiązkowy', day1, null) +
        renderTrainingCard(comp, 2, 'Dzień 2 — Trening obowiązkowy', day2, day1) +
      '</div>'
    );
  }

  function renderTrainingCard(comp, day, title, draw, prevDraw) {
    var pMap = getParticipantMap(comp);
    var tMap = getTeamMap(comp);
    var bodyHtml = '';

    if (!draw) {
      bodyHtml = '<p class="text-muted">Nie przeprowadzono jeszcze losowania dla tego dnia treningu.</p>';
    } else {
      var complianceHtml = renderComplianceList(draw.compliance);
      var rows = extractTrainingRows(comp, draw, prevDraw, pMap, tMap);
      var trs = '';
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        trs +=
          '<tr>' +
            '<td><span class="sector-pill">' + escapeHtml(r.sector) + (r.half ? ' (' + escapeHtml(r.half) + ')' : '') + '</span></td>' +
            '<td class="mono">' + (r.peg ? escapeHtml(r.peg) : '—') + '</td>' +
            '<td><strong>' + escapeHtml(r.anglerName) + '</strong></td>' +
            '<td>' + (r.teamName ? '<span class="badge badge-sky">' + escapeHtml(r.teamName) + '</span>' : '<span class="text-muted">Indywidualny</span>') + '</td>' +
            (day === 2 ? '<td class="mono">' + (r.prevSector ? '<span class="badge badge-slate">D1: ' + escapeHtml(r.prevSector) + '</span>' : '—') + '</td>' : '') +
          '</tr>';
      }

      bodyHtml =
        complianceHtml +
        (draw.warnings && draw.warnings.length ? '<div class="alert alert-warning mt-12"><ul>' + draw.warnings.map(function (w) { return '<li>' + escapeHtml(w) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<div class="table-wrap mt-12">' +
          '<table class="data-table">' +
            '<thead><tr><th>Sektor</th><th>Stan.</th><th>Zawodnik</th><th>Drużyna</th>' + (day === 2 ? '<th>Dzień 1</th>' : '') + '</tr></thead>' +
            '<tbody>' + (trs || '<tr><td colspan="5" class="text-center text-muted">Brak przypisań</td></tr>') + '</tbody>' +
          '</table>' +
        '</div>';
    }

    return (
      '<div class="card" style="margin-top:0;">' +
        '<div class="card-header">' +
          '<div><h2 class="card-title">' + escapeHtml(title) + '</h2>' + (draw && draw.timestamp ? '<p class="card-subtitle">Wylosowano: ' + escapeHtml(formatTimestamp(draw.timestamp)) + '</p>' : '') + '</div>' +
          '<div class="btn-group">' +
            '<button type="button" class="btn btn-primary btn-sm" data-action="draw-training" data-day="' + day + '">' + (draw ? 'Losuj ponownie' : 'Losuj trening D' + day) + '</button>' +
            (draw ? '<button type="button" class="btn btn-outline btn-sm" data-action="print-training" data-day="' + day + '">' + ICONS.print + ' Drukuj</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="card-body">' + bodyHtml + '</div>' +
      '</div>'
    );
  }

  function formatHalfLabel(half) {
    if (!half) return '';
    if (half === 'half1') return 'połowa 1';
    if (half === 'half2') return 'połowa 2';
    if (half === 'middle') return 'środek';
    return String(half);
  }

  function extractTrainingRows(comp, draw, prevDraw, pMap, tMap) {
    var rows = [];
    var prevSecMap = (prevDraw && prevDraw.sectorAssignments) || {};
    var secAssign = draw.sectorAssignments || {};
    var pegAssign = draw.pegAssignments || {};
    var halfAssign = draw.halfAssignments || draw.subsectorAssignments || {};

    var ids = Object.keys(secAssign);
    if (ids.length > 0) {
      for (var i = 0; i < ids.length; i++) {
        var pid = ids[i];
        var p = pMap[pid];
        var tm = p && p.teamId ? tMap[p.teamId] : null;
        rows.push({
          participantId: pid,
          sector: secAssign[pid],
          half: formatHalfLabel(halfAssign[pid]),
          peg: pegAssign[pid] || '',
          anglerName: p ? fullName(p) : pid,
          teamName: tm ? tm.name : '',
          prevSector: prevSecMap[pid] || ''
        });
      }
    } else if (Array.isArray(draw.assignments)) {
      for (var a = 0; a < draw.assignments.length; a++) {
        var asg = draw.assignments[a];
        var ap = pMap[asg.participantId];
        var atm = ap && ap.teamId ? tMap[ap.teamId] : null;
        rows.push({
          participantId: asg.participantId,
          sector: asg.sector,
          half: asg.half || asg.subsector || '',
          peg: asg.peg || '',
          anglerName: ap ? fullName(ap) : (asg.name || asg.participantId),
          teamName: atm ? atm.name : (asg.teamName || ''),
          prevSector: prevSecMap[asg.participantId] || ''
        });
      }
    }

    rows.sort(function (a, b) {
      if (a.sector !== b.sector) return String(a.sector).localeCompare(String(b.sector));
      if (a.peg && b.peg) return Number(a.peg) - Number(b.peg);
      if (a.teamName !== b.teamName) return String(a.teamName).localeCompare(String(b.teamName));
      return String(a.anglerName).localeCompare(String(b.anglerName));
    });
    return rows;
  }

  /* ========================================================================
     TAB 5: Losowanie Tur (ZOSW IX.1-10)
     ======================================================================== */
  function renderTabDraws(comp, uiState) {
    var roundsCount = comp.roundsCount || 2;
    var round = Math.min(Math.max(1, uiState.drawRound || 1), roundsCount);
    var rKey = String(round);
    var draw = (comp.draws && comp.draws[rKey]) || null;
    var layout = getSafeLayout(comp);
    var pMap = getParticipantMap(comp);
    var tMap = getTeamMap(comp);

    var readiness = { ok: true, errors: [], warnings: [], eligibleParticipants: [], layout: layout };
    if (ZOSW.Draw && typeof ZOSW.Draw.validateDrawReadiness === 'function') {
      try {
        readiness = ZOSW.Draw.validateDrawReadiness(comp, round) || readiness;
      } catch (e) {
        readiness = { ok: false, errors: ['Błąd walidacji gotowości: ' + e.message], warnings: [], eligibleParticipants: [], layout: layout };
      }
    }

    var prevPriv = { participantIds: [], teamIds: [] };
    if (round > 1 && ZOSW.Draw && typeof ZOSW.Draw.getPreviousPrivilegedHolders === 'function') {
      try {
        prevPriv = ZOSW.Draw.getPreviousPrivilegedHolders(comp, round) || prevPriv;
      } catch (e) {}
    }

    var hasSectors = !!(draw && draw.sectorAssignments && Object.keys(draw.sectorAssignments).length > 0);
    var hasPegs = !!(draw && draw.pegAssignments && Object.keys(draw.pegAssignments).length > 0);

    // Round tabs
    var roundTabsHtml = '<div class="subtabs">';
    for (var r = 1; r <= roundsCount; r++) {
      var rd = comp.draws && comp.draws[String(r)];
      var rdDone = rd && rd.pegAssignments && Object.keys(rd.pegAssignments).length > 0;
      roundTabsHtml += '<button type="button" class="subtab-btn' + (round === r ? ' active' : '') + '" data-action="select-draw-round" data-round="' + r + '">Tura ' + r + (rdDone ? ' ✓' : '') + '</button>';
    }
    roundTabsHtml += '</div>';

    // Readiness Banner
    var readinessHtml = '';
    if (readiness.errors && readiness.errors.length > 0) {
      readinessHtml += '<div class="alert alert-danger mb-12"><div><strong>Losowanie zablokowane — popraw błędy:</strong><ul>' +
        readiness.errors.map(function (er) { return '<li>' + escapeHtml(er) + '</li>'; }).join('') +
        '</ul></div></div>';
    } else {
      readinessHtml += '<div class="alert alert-success mb-12"><div><strong>Gotowość do losowania Tury ' + round + ':</strong> ' +
        ((readiness.eligibleParticipants && readiness.eligibleParticipants.length) || 0) + ' potwierdzonych zawodników na ' +
        layout.totalPegs + ' stanowisk (' + layout.sectors.length + ' sektorów).</div></div>';
    }
    if (readiness.warnings && readiness.warnings.length > 0) {
      readinessHtml += '<div class="alert alert-warning mb-12"><div><strong>Ostrzeżenia:</strong><ul>' +
        readiness.warnings.map(function (w) { return '<li>' + escapeHtml(w) + '</li>'; }).join('') +
        '</ul></div></div>';
    }

    // Two-step stepper (ZOSW IX.3)
    var stepperHtml =
      '<div class="draw-stepper">' +
        '<div class="step-box ' + (hasSectors ? 'step-done' : 'step-active') + '">' +
          '<div class="step-num">Etap 1 • ZOSW IX.3</div>' +
          '<div class="step-title">Losowanie sektorów</div>' +
          '<div class="text-muted" style="font-size:12px;">Przydział sektorów (maks. 1 zawodnik z drużyny w sektorze, III.7).</div>' +
          '<div><button type="button" class="btn btn-primary btn-sm" data-action="draw-stage-1" data-round="' + round + '"' + (!readiness.ok ? ' disabled' : '') + '>' + (hasSectors ? 'Losuj sektory ponownie' : 'Etap 1: Losuj sektory') + '</button></div>' +
        '</div>' +
        '<div class="step-box ' + (hasPegs ? 'step-done' : (hasSectors ? 'step-active' : '')) + '">' +
          '<div class="step-num">Etap 2 • ZOSW IX.3 & IX.6–9</div>' +
          '<div class="step-title">Losowanie stanowisk</div>' +
          '<div class="text-muted" style="font-size:12px;">Przydział numerów stanowisk z ochroną uprzywilejowanych ★ i zakazem powtórki stanowiska.</div>' +
          '<div><button type="button" class="btn btn-teal btn-sm" data-action="draw-stage-2" data-round="' + round + '"' + (!hasSectors || !readiness.ok ? ' disabled' : '') + '>' + (hasPegs ? 'Losuj stanowiska ponownie' : 'Etap 2: Losuj stanowiska') + '</button></div>' +
        '</div>' +
        '<div class="step-box">' +
          '<div class="step-num">Skrót komisji sędziowskiej</div>' +
          '<div class="step-title">Pełne losowanie dwuetapowe</div>' +
          '<div class="text-muted" style="font-size:12px;">Wykonuje kolejno Etap 1 (sektory) i Etap 2 (stanowiska) z pełnym audytem ZOSW.</div>' +
          '<div class="btn-group">' +
            '<button type="button" class="btn btn-navy btn-sm" data-action="draw-full" data-round="' + round + '"' + (!readiness.ok ? ' disabled' : '') + '>' + (hasPegs ? 'Losuj ponownie (Etap 1 + 2)' : 'Losuj pełną turę (Etap 1 + 2)') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    // Previous privileged tracker (for Round 2+)
    var prevPrivHtml = '';
    if (round > 1) {
      var prevPIds = toArray(prevPriv.participantIds);
      var prevTIds = toArray(prevPriv.teamIds);
      prevPrivHtml =
        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">Kontrola stanowisk uprzywilejowanych przed Turą ' + round + ' (ZOSW IX.7–9)</h3></div>' +
          '<div class="card-body">' +
            (prevPIds.length === 0
              ? '<span class="text-muted">Brak wcześniej rozlosowanych stanowisk uprzywilejowanych (rozlosuj najpierw Turę 1).</span>'
              : '<div style="display:flex;flex-direction:column;gap:8px;">' +
                  '<div><strong>Zawodnicy losujący w pierwszej kolejności (bez stanowisk ★):</strong> ' +
                    prevPIds.map(function (id) { return '<span class="priv-star">★ ' + escapeHtml(pMap[id] ? fullName(pMap[id]) : id) + '</span>'; }).join(' ') +
                  '</div>' +
                  (!comp.ignoreTeamPrivileged && prevTIds.length > 0
                    ? '<div><strong>Drużyny z wykorzystanym limitem stanowisk ★:</strong> ' +
                        prevTIds.map(function (tid) { return '<span class="badge badge-gold">' + escapeHtml(tMap[tid] ? tMap[tid].name : tid) + '</span>'; }).join(' ') +
                      '</div>'
                    : (comp.ignoreTeamPrivileged ? '<div class="text-muted">Tryb kwalifikacji GPP (IX.10): limit drużynowy wyłączony.</div>' : '')) +
                '</div>') +
          '</div>' +
        '</div>';
    }

    // Results of draw
    var drawBodyHtml = '';
    if (draw && (hasSectors || hasPegs)) {
      var pegToAngler = {};
      var pegInfoMap = {};
      for (var pi = 0; pi < layout.pegs.length; pi++) {
        pegInfoMap[layout.pegs[pi].peg] = layout.pegs[pi];
      }

      if (hasPegs) {
        var pids = Object.keys(draw.pegAssignments);
        for (var k = 0; k < pids.length; k++) {
          var pid = pids[k];
          pegToAngler[draw.pegAssignments[pid]] = pMap[pid];
        }
      }

      // Draw order info for Round 2+
      var drawOrderHtml = '';
      if (draw.drawOrder && draw.drawOrder.length > 0 && round > 1) {
        var firstWave = [];
        for (var oi = 0; oi < draw.drawOrder.length; oi++) {
          var item = draw.drawOrder[oi];
          var oPid = typeof item === 'string' ? item : (item.participantId || item.id);
          var isPrio = typeof item === 'object' ? (item.priority || item.isPriority || item.hadPreviousPrivileged) : hasInSetOrArr(prevPriv.participantIds, oPid);
          if (isPrio) firstWave.push(pMap[oPid] ? fullName(pMap[oPid]) : oPid);
        }
        if (firstWave.length > 0) {
          drawOrderHtml = '<div class="alert alert-info mt-12"><div><strong>Kolejność losowania (ZOSW IX.8–9):</strong> W pierwszej kolejności losowali uprzywilejowani z poprzednich tur (' + firstWave.length + '): ' + escapeHtml(firstWave.join(', ')) + '.</div></div>';
        }
      }

      // Filterable table
      var secFilter = uiState.drawSectorFilter || 'ALL';
      var secFilterBtns = '<button type="button" class="subtab-btn' + (secFilter === 'ALL' ? ' active' : '') + '" data-action="filter-draw-sector" data-sector="ALL">Wszystkie sektory</button>';
      for (var sf = 0; sf < layout.sectors.length; sf++) {
        var lettr = layout.sectors[sf].letter;
        secFilterBtns += '<button type="button" class="subtab-btn' + (secFilter === lettr ? ' active' : '') + '" data-action="filter-draw-sector" data-sector="' + escapeHtml(lettr) + '">Sektor ' + escapeHtml(lettr) + '</button>';
      }

      var tableRows = [];
      var assignedIds = Object.keys(draw.sectorAssignments || {});
      for (var ai = 0; ai < assignedIds.length; ai++) {
        var aid = assignedIds[ai];
        var aSec = draw.sectorAssignments[aid];
        if (secFilter !== 'ALL' && aSec !== secFilter) continue;
        var aPeg = hasPegs ? draw.pegAssignments[aid] : null;
        var aInfo = aPeg ? pegInfoMap[aPeg] : null;
        var aPart = pMap[aid];
        var aTeam = aPart && aPart.teamId ? tMap[aPart.teamId] : null;

        // Collect previous rounds' sector/peg
        var prevHistory = [];
        for (var pr = 1; pr < round; pr++) {
          var pDraw = comp.draws && comp.draws[String(pr)];
          if (pDraw && pDraw.sectorAssignments && pDraw.sectorAssignments[aid]) {
            var pSec = pDraw.sectorAssignments[aid];
            var pPeg = pDraw.pegAssignments && pDraw.pegAssignments[aid];
            var pPriv = pPeg && pegInfoMap[pPeg] && pegInfoMap[pPeg].isPrivileged;
            prevHistory.push('T' + pr + ': ' + pSec + (pPeg ? '-' + pPeg : '') + (pPriv ? '★' : ''));
          }
        }

        tableRows.push({
          participantId: aid,
          sector: aSec,
          peg: aPeg,
          subsector: aInfo ? aInfo.subsector : '',
          isPrivileged: !!(aInfo && aInfo.isPrivileged),
          privilegedReason: aInfo ? aInfo.privilegedReason : '',
          isBalancing: !!(aInfo && aInfo.isBalancing),
          angler: aPart,
          team: aTeam,
          prevHistory: prevHistory.join(' | ')
        });
      }

      tableRows.sort(function (a, b) {
        if (a.sector !== b.sector) return String(a.sector).localeCompare(String(b.sector));
        if (a.peg && b.peg) return a.peg - b.peg;
        return fullName(a.angler).localeCompare(fullName(b.angler));
      });

      var tbodyHtml = '';
      for (var tr = 0; tr < tableRows.length; tr++) {
        var row = tableRows[tr];
        tbodyHtml +=
          '<tr class="' + (row.isPrivileged ? 'row-privileged' : '') + '">' +
            '<td><span class="sector-pill">' + escapeHtml(row.sector) + (row.subsector ? ' / ' + escapeHtml(row.subsector) : '') + '</span>' + (row.isBalancing ? ' <span class="badge badge-teal" title="Zawodnik bilansujący (III.9)">⇄ bilans</span>' : '') + '</td>' +
            '<td>' +
              (row.peg
                ? '<span class="peg-pill' + (row.isPrivileged ? ' is-priv' : '') + '">' + row.peg + '</span>' +
                  (row.isPrivileged ? ' <span class="priv-star" title="' + escapeHtml(row.privilegedReason || 'Uprzywilejowane') + '">★</span>' : '')
                : '<span class="text-muted">Oczekuje na Etap 2</span>') +
            '</td>' +
            '<td><strong>' + escapeHtml(fullName(row.angler)) + '</strong>' + (row.angler && row.angler.club ? '<div class="text-muted" style="font-size:11.5px;">' + escapeHtml(row.angler.club) + '</div>' : '') + '</td>' +
            '<td>' + (row.team ? '<span class="badge badge-sky">' + escapeHtml(row.team.name) + '</span>' : '<span class="text-muted">Indywidualny</span>') + '</td>' +
            (round > 1 ? '<td class="mono">' + (row.prevHistory ? '<span class="badge badge-slate">' + escapeHtml(row.prevHistory) + '</span>' : '—') + '</td>' : '') +
            '<td class="text-right">' +
              (hasPegs
                ? '<button type="button" class="btn btn-outline btn-xs" data-action="print-start-card-single" data-round="' + round + '" data-participant="' + escapeHtml(row.participantId) + '">' + ICONS.print + ' Karta</button>'
                : '—') +
            '</td>' +
          '</tr>';
      }

      drawBodyHtml =
        '<div class="card">' +
          '<div class="card-header">' +
            '<div><h3 class="card-title">Audyt zgodności z przepisami ZOSW — Tura ' + round + '</h3>' + (draw.timestamp ? '<p class="card-subtitle">Etap: ' + (hasPegs ? 'Zakończony (Sektory + Stanowiska)' : 'Etap 1 (tylko Sektory)') + ' • ' + escapeHtml(formatTimestamp(draw.timestamp)) + '</p>' : '') + '</div>' +
            '<div class="btn-group">' +
              (hasPegs ? '<button type="button" class="btn btn-outline btn-sm" data-action="print-draw" data-round="' + round + '">' + ICONS.print + ' Drukuj listę losowania</button>' : '') +
              (hasPegs ? '<button type="button" class="btn btn-navy btn-sm" data-action="print-start-cards" data-round="' + round + '">' + ICONS.print + ' Drukuj Karty Startowe (ZOSW)</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="card-body">' +
            renderComplianceList(draw.compliance) +
            drawOrderHtml +
            (draw.warnings && draw.warnings.length ? '<div class="alert alert-warning mt-12"><ul>' + draw.warnings.map(function (w) { return '<li>' + escapeHtml(w) + '</li>'; }).join('') + '</ul></div>' : '') +
          '</div>' +
        '</div>' +

        (hasPegs
          ? '<div class="card"><div class="card-header"><h3 class="card-title">Mapa obsady stanowisk — Tura ' + round + '</h3></div><div class="card-body">' + renderShorelineMap(comp, { interactive: false, pegToAngler: pegToAngler }) + '</div></div>'
          : '') +

        '<div class="card">' +
          '<div class="card-header">' +
            '<h3 class="card-title">Tabela przydziałów — Tura ' + round + ' (' + tableRows.length + ')</h3>' +
            '<div class="subtabs">' + secFilterBtns + '</div>' +
          '</div>' +
          '<div class="table-wrap">' +
            '<table class="data-table">' +
              '<thead><tr><th>Sektor</th><th>Stanowisko</th><th>Zawodnik</th><th>Drużyna</th>' + (round > 1 ? '<th>Poprzednie tury</th>' : '') + '<th class="text-right">Karta startowa</th></tr></thead>' +
              '<tbody>' + tbodyHtml + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';
    } else {
      drawBodyHtml = '<div class="card"><div class="card-body text-center text-muted" style="padding:32px;">Rozpocznij losowanie Tury ' + round + ' klikając <strong>Etap 1: Losuj sektory</strong> lub <strong>Losuj pełną turę</strong> powyżej.</div></div>';
    }

    return (
      '<div class="toolbar">' +
        roundTabsHtml +
        '<div class="btn-group">' +
          (hasPegs ? '<button type="button" class="btn btn-outline btn-sm" data-action="print-draw" data-round="' + round + '">' + ICONS.print + ' Lista losowania</button>' : '') +
          (hasPegs ? '<button type="button" class="btn btn-navy btn-sm" data-action="print-start-cards" data-round="' + round + '">' + ICONS.print + ' Karty Startowe</button>' : '') +
        '</div>' +
      '</div>' +
      readinessHtml +
      stepperHtml +
      prevPrivHtml +
      drawBodyHtml
    );
  }

  function renderComplianceList(compliance) {
    if (!compliance || compliance.length === 0) {
      return '<div class="text-muted" style="font-size:12.5px;">Brak wpisów audytu zgodności.</div>';
    }
    var html = '<div class="compliance-grid">';
    for (var i = 0; i < compliance.length; i++) {
      var item = compliance[i];
      if (typeof item === 'string') {
        html += '<div class="compliance-item"><span>✓</span><span>' + escapeHtml(item) + '</span></div>';
      } else {
        var ok = item.ok !== false && item.passed !== false;
        var label = item.label || item.rule || item.message || item.text || '';
        var detail = item.detail || item.description || '';
        html += '<div class="compliance-item' + (!ok ? ' failed' : '') + '">' +
          '<span>' + (ok ? '✓' : '✕') + '</span>' +
          '<span><strong>' + escapeHtml(label) + '</strong>' + (detail ? ' — ' + escapeHtml(detail) : '') + '</span>' +
        '</div>';
      }
    }
    html += '</div>';
    return html;
  }

  /* ========================================================================
     TAB 6: Ważenie i Wyniki (ZOSW XII & XIII)
     ======================================================================== */
  function renderTabResults(comp, uiState) {
    var roundsCount = comp.roundsCount || 2;
    var subtab = uiState.resultsSubtab || 'weighin';
    var round = Math.min(Math.max(1, uiState.resultsRound || 1), roundsCount);

    var subtabsHtml =
      '<div class="subtabs">' +
        '<button type="button" class="subtab-btn' + (subtab === 'weighin' ? ' active' : '') + '" data-action="switch-results-subtab" data-subtab="weighin">Wprowadzanie wag</button>' +
        '<button type="button" class="subtab-btn' + (subtab === 'sector' ? ' active' : '') + '" data-action="switch-results-subtab" data-subtab="sector">Klasyfikacja sektorowa</button>' +
        '<button type="button" class="subtab-btn' + (subtab === 'individual' ? ' active' : '') + '" data-action="switch-results-subtab" data-subtab="individual">Klasyfikacja indywidualna</button>' +
        '<button type="button" class="subtab-btn' + (subtab === 'team' ? ' active' : '') + '" data-action="switch-results-subtab" data-subtab="team">Klasyfikacja drużynowa</button>' +
      '</div>';

    var roundSelectorHtml = '';
    if (subtab === 'weighin' || subtab === 'sector') {
      roundSelectorHtml = '<div class="subtabs">';
      for (var r = 1; r <= roundsCount; r++) {
        roundSelectorHtml += '<button type="button" class="subtab-btn' + (round === r ? ' active' : '') + '" data-action="select-results-round" data-round="' + r + '">Tura ' + r + '</button>';
      }
      roundSelectorHtml += '</div>';
    }

    var contentHtml = '';
    if (subtab === 'weighin') {
      contentHtml = renderWeighInView(comp, round);
    } else if (subtab === 'sector') {
      contentHtml = renderSectorStandingsView(comp, round);
    } else if (subtab === 'individual') {
      contentHtml = renderIndividualStandingsView(comp);
    } else {
      contentHtml = renderTeamStandingsView(comp);
    }

    return (
      '<div class="toolbar">' +
        '<div class="toolbar-group">' + subtabsHtml + roundSelectorHtml + '</div>' +
        '<div class="btn-group">' +
          '<button type="button" class="btn btn-outline btn-sm" data-action="print-protocol-round" data-round="' + round + '">' + ICONS.print + ' Drukuj protokół Tury ' + round + '</button>' +
          '<button type="button" class="btn btn-navy btn-sm" data-action="print-protocol-final">' + ICONS.print + ' Drukuj końcowy protokół zawodów</button>' +
        '</div>' +
      '</div>' +
      contentHtml
    );
  }

  function renderWeighInView(comp, round) {
    var draw = comp.draws && comp.draws[String(round)];
    if (!draw || !draw.pegAssignments || Object.keys(draw.pegAssignments).length === 0) {
      return '<div class="alert alert-warning">Aby wprowadzać wagi dla Tury ' + round + ', najpierw przeprowadź losowanie stanowisk w zakładce <strong>Losowanie Tur</strong>.</div>';
    }

    var layout = getSafeLayout(comp);
    var pMap = getParticipantMap(comp);
    var tMap = getTeamMap(comp);
    var pegInfoMap = {};
    for (var i = 0; i < layout.pegs.length; i++) pegInfoMap[layout.pegs[i].peg] = layout.pegs[i];

    var standings = null;
    if (ZOSW.Scoring && typeof ZOSW.Scoring.calculateRoundStandings === 'function') {
      try {
        standings = ZOSW.Scoring.calculateRoundStandings(comp, round);
      } catch (e) {}
    }
    var byP = (standings && standings.byParticipant) || {};

    // Group participants by unit (subsector if enabled, else sector)
    var grouped = {};
    var unitOrder = [];
    for (var s = 0; s < layout.sectors.length; s++) {
      var sec = layout.sectors[s];
      if (comp.useSubsectors && sec.subsectors && sec.subsectors.length) {
        for (var sb = 0; sb < sec.subsectors.length; sb++) {
          var sid = sec.subsectors[sb].id;
          grouped[sid] = [];
          unitOrder.push(sid);
        }
      } else {
        grouped[sec.letter] = [];
        unitOrder.push(sec.letter);
      }
    }

    var pids = Object.keys(draw.pegAssignments);
    for (var k = 0; k < pids.length; k++) {
      var pid = pids[k];
      var peg = draw.pegAssignments[pid];
      var info = pegInfoMap[peg];
      var unitId = (comp.useSubsectors && info && info.subsector) ? info.subsector : (draw.sectorAssignments[pid] || (info ? info.sector : '?'));
      if (!grouped[unitId]) {
        grouped[unitId] = [];
        unitOrder.push(unitId);
      }
      grouped[unitId].push({
        participantId: pid,
        peg: peg,
        isPrivileged: !!(info && info.isPrivileged),
        isBalancing: !!(info && info.isBalancing),
        angler: pMap[pid],
        team: pMap[pid] && pMap[pid].teamId ? tMap[pMap[pid].teamId] : null
      });
    }

    var html = '';
    for (var uIdx = 0; uIdx < unitOrder.length; uIdx++) {
      var uKey = unitOrder[uIdx];
      var list = grouped[uKey] || [];
      if (list.length === 0) continue;
      list.sort(function (a, b) { return a.peg - b.peg; });

      var trs = '';
      for (var r = 0; r < list.length; r++) {
        var row = list[r];
        var entry = getEntryForParticipant(comp, round, row.participantId);
        var calc = (ZOSW.Scoring && typeof ZOSW.Scoring.calculateNetWeight === 'function')
          ? ZOSW.Scoring.calculateNetWeight(entry)
          : { finalWeight: entry.validWeightGrams || 0 };
        var st = byP[row.participantId] || null;
        var ptsVal = st ? (st.totalSectorPoints !== undefined ? st.totalSectorPoints : st.sectorPoints) : null;
        var isDsq = entry.status === 'dsq_round' || entry.status === 'dsq_all';

        trs +=
          '<tr data-weigh-row="' + escapeHtml(row.participantId) + '" class="' + (isDsq ? 'row-dsq' : '') + '">' +
            '<td><span class="peg-pill' + (row.isPrivileged ? ' is-priv' : '') + '">' + row.peg + '</span>' + (row.isBalancing ? ' <span class="badge badge-teal">⇄</span>' : '') + '</td>' +
            '<td><strong>' + escapeHtml(fullName(row.angler)) + '</strong>' + (row.team ? '<div class="text-muted" style="font-size:11.5px;">' + escapeHtml(row.team.name) + '</div>' : '') + '</td>' +
            '<td><input type="number" min="0" step="1" class="weight-input" data-weigh-field="validWeightGrams" data-round="' + round + '" data-participant="' + escapeHtml(row.participantId) + '" value="' + (Number(entry.validWeightGrams) || 0) + '"></td>' +
            '<td class="text-center"><input type="checkbox" data-weigh-field="caughtZeroGrams" data-round="' + round + '" data-participant="' + escapeHtml(row.participantId) + '"' + (entry.caughtZeroGrams ? ' checked' : '') + ' title="Złowiona ryba o masie 0 g na wadze = 5 g (ZOSW XII.6)"></td>' +
            '<td><input type="number" min="0" step="1" class="weight-input narrow" data-weigh-field="undersizedWeightGrams" data-round="' + round + '" data-participant="' + escapeHtml(row.participantId) + '" value="' + (Number(entry.undersizedWeightGrams) || 0) + '" title="Odjęcie 2× masy ryb niewymiarowych (XIII.2)"></td>' +
            '<td class="text-center"><input type="checkbox" data-weigh-field="dirtyFishPenalty" data-round="' + round + '" data-participant="' + escapeHtml(row.participantId) + '"' + (entry.dirtyFishPenalty ? ' checked' : '') + ' title="Kara za ryby zabrudzone -5% (XIII.3)"></td>' +
            '<td><input type="number" min="0" step="1" class="weight-input narrow" data-weigh-field="sectorPenaltyPoints" data-round="' + round + '" data-participant="' + escapeHtml(row.participantId) + '" value="' + (Number(entry.sectorPenaltyPoints) || 0) + '" title="Punkty karne sektorowe (XIII.4–8) bez przesuwania innych"></td>' +
            '<td>' +
              '<select class="form-control form-control-sm" style="min-width:118px;" data-weigh-field="status" data-round="' + round + '" data-participant="' + escapeHtml(row.participantId) + '">' +
                '<option value="ok"' + (entry.status === 'ok' ? ' selected' : '') + '>OK</option>' +
                '<option value="dns"' + (entry.status === 'dns' ? ' selected' : '') + '>Nieobecny (DNS)</option>' +
                '<option value="dsq_round"' + (entry.status === 'dsq_round' ? ' selected' : '') + '>DSQ tura</option>' +
                '<option value="dsq_all"' + (entry.status === 'dsq_all' ? ' selected' : '') + '>DSQ zawody</option>' +
              '</select>' +
            '</td>' +
            '<td class="text-right"><span class="weight-net" data-live-net="' + escapeHtml(row.participantId) + '">' + formatWeight(calc.finalWeight) + '</span></td>' +
            '<td class="text-center"><span class="points-pill' + (isDsq ? ' is-dsq' : (ptsVal === 1 ? ' top-1' : (ptsVal === 2 ? ' top-2' : (ptsVal === 3 ? ' top-3' : '')))) + '" data-live-pts="' + escapeHtml(row.participantId) + '">' + (ptsVal !== null ? formatPoints(ptsVal) : '—') + '</span></td>' +
            '<td><input type="text" class="form-control form-control-sm" style="min-width:110px;" placeholder="Uwagi…" data-weigh-field="notes" data-round="' + round + '" data-participant="' + escapeHtml(row.participantId) + '" value="' + escapeHtml(entry.notes || '') + '"></td>' +
          '</tr>';
      }

      html +=
        '<div class="card">' +
          '<div class="card-header">' +
            '<h3 class="card-title">' + (comp.useSubsectors ? 'Podsektor ' : 'Sektor ') + escapeHtml(uKey) + ' — Ważenie (Tura ' + round + ')</h3>' +
            '<span class="badge badge-sky">' + list.length + ' zawodników</span>' +
          '</div>' +
          '<div class="table-wrap">' +
            '<table class="data-table">' +
              '<thead><tr>' +
                '<th>Stan.</th><th>Zawodnik</th><th>Wymiarowe [g]</th><th class="text-center" title="Złowione 0g = 5g (XII.6)">0g=5g</th><th>Niewym. [g]</th><th class="text-center" title="Zabrudzone -5% (XIII.3)">-5%</th><th title="Punkty karne sektorowe">Karne</th><th>Status</th><th class="text-right">Wynik netto</th><th class="text-center">Pkt sekt.</th><th>Uwagi sędziego</th>' +
              '</tr></thead>' +
              '<tbody>' + trs + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';
    }

    return html;
  }

  function renderSectorStandingsView(comp, round) {
    if (!ZOSW.Scoring || typeof ZOSW.Scoring.calculateRoundStandings !== 'function') {
      return '<div class="alert alert-danger">Moduł punktacji (window.ZOSW.Scoring) nie jest załadowany.</div>';
    }
    var draw = comp.draws && comp.draws[String(round)];
    if (!draw || !draw.pegAssignments || Object.keys(draw.pegAssignments).length === 0) {
      return '<div class="alert alert-warning">Brak losowania stanowisk dla Tury ' + round + '.</div>';
    }

    var res = ZOSW.Scoring.calculateRoundStandings(comp, round);
    var pMap = getParticipantMap(comp);
    var tMap = getTeamMap(comp);
    var units = res.units || [];
    var unitKeys = Array.isArray(units) ? null : Object.keys(units);
    var unitList = Array.isArray(units)
      ? units
      : unitKeys.map(function (k) { return { id: k, rows: units[k].rows || units[k] }; });

    var html = '';
    for (var i = 0; i < unitList.length; i++) {
      var unit = unitList[i];
      var rows = unit.rows || unit.entries || [];
      var trs = '';
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        var p = pMap[row.participantId];
        var tm = p && p.teamId ? tMap[p.teamId] : null;
        var pts = row.totalSectorPoints !== undefined ? row.totalSectorPoints : row.sectorPoints;
        var basePts = row.baseSectorPoints !== undefined ? row.baseSectorPoints : pts;
        var penPts = row.sectorPenaltyPoints || 0;
        var isBal = !!row.isBalancingRow;
        var isDsq = row.status === 'dsq_round' || row.status === 'dsq_all';
        trs +=
          '<tr class="' + (isBal ? 'row-balancing' : (isDsq ? 'row-dsq' : '')) + '">' +
            '<td class="mono fw-700">' + (row.rank !== undefined && row.rank !== null ? formatPoints(row.rank) : '—') + '</td>' +
            '<td><span class="peg-pill">' + escapeHtml(row.peg || '—') + '</span></td>' +
            '<td><strong>' + escapeHtml(p ? fullName(p) : (row.name || row.participantId)) + '</strong>' + (isBal ? ' <span class="badge badge-teal">Bilansujący z ' + escapeHtml(row.subsector || 'podsektora 1') + ' (III.9)</span>' : '') + '</td>' +
            '<td>' + (tm ? escapeHtml(tm.name) : '<span class="text-muted">Indywidualny</span>') + '</td>' +
            '<td class="text-right mono fw-700">' + formatWeight(row.finalWeight !== undefined ? row.finalWeight : row.weight) + '</td>' +
            '<td class="text-center mono">' + formatPoints(basePts) + (penPts ? ' <span class="text-danger">+' + penPts + '</span>' : '') + '</td>' +
            '<td class="text-center"><span class="points-pill' + (isDsq ? ' is-dsq' : (pts === 1 ? ' top-1' : (pts === 2 ? ' top-2' : (pts === 3 ? ' top-3' : '')))) + '">' + formatPoints(pts) + '</span></td>' +
            '<td>' + renderStatusBadge(row.status) + '</td>' +
          '</tr>';
      }

      html +=
        '<div class="card">' +
          '<div class="card-header">' +
            '<h3 class="card-title">' + (comp.useSubsectors ? 'Podsektor ' : 'Sektor ') + escapeHtml(unit.id || unit.sector || unit.name) + ' — Klasyfikacja (Tura ' + round + ')</h3>' +
            '<span class="badge badge-slate">Maks. liczebność jednostki: ' + escapeHtml(res.maxUnitSize || '—') + '</span>' +
          '</div>' +
          '<div class="table-wrap">' +
            '<table class="data-table">' +
              '<thead><tr><th>M-ce</th><th>Stan.</th><th>Zawodnik</th><th>Drużyna</th><th class="text-right">Waga netto</th><th class="text-center">Pkt bazowe / karne</th><th class="text-center">Pkt sektorowe</th><th>Status</th></tr></thead>' +
              '<tbody>' + trs + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';
    }

    // Team round summary if teams exist
    var teamRound = res.teamRound || [];
    if (teamRound.length > 0) {
      var tRows = '';
      for (var tr = 0; tr < teamRound.length; tr++) {
        var trItem = teamRound[tr];
        var teamObj = tMap[trItem.teamId];
        tRows +=
          '<tr>' +
            '<td class="mono fw-700">' + escapeHtml(trItem.rank || (tr + 1)) + (trItem.exAequo ? ' <span class="badge badge-gold">ex aequo</span>' : '') + '</td>' +
            '<td><strong>' + escapeHtml(teamObj ? teamObj.name : (trItem.teamName || trItem.teamId)) + '</strong></td>' +
            '<td class="text-center"><span class="points-pill">' + formatPoints(trItem.totalSectorPoints !== undefined ? trItem.totalSectorPoints : trItem.points) + '</span></td>' +
            '<td class="text-right mono fw-700">' + formatWeight(trItem.totalWeight !== undefined ? trItem.totalWeight : trItem.weight) + '</td>' +
            '<td class="text-center mono">' + (trItem.missingSlots || 0) + '</td>' +
          '</tr>';
      }
      html +=
        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">Wyniki drużynowe — Tura ' + round + '</h3></div>' +
          '<div class="table-wrap">' +
            '<table class="data-table">' +
              '<thead><tr><th>M-ce</th><th>Drużyna</th><th class="text-center">Suma pkt sekt.</th><th class="text-right">Suma wag</th><th class="text-center">Braki (XII.18)</th></tr></thead>' +
              '<tbody>' + tRows + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';
    }

    return html || '<div class="alert alert-info">Brak danych klasyfikacji sektorowej dla Tury ' + round + '.</div>';
  }

  function renderIndividualStandingsView(comp) {
    if (!ZOSW.Scoring || typeof ZOSW.Scoring.calculateOverallStandings !== 'function') {
      return '<div class="alert alert-danger">Moduł punktacji (window.ZOSW.Scoring) nie jest załadowany.</div>';
    }
    var overall = ZOSW.Scoring.calculateOverallStandings(comp);
    var list = (overall && overall.individual) || [];
    var roundsCalc = (overall && overall.roundsCalculated) || [];
    var pMap = getParticipantMap(comp);
    var tMap = getTeamMap(comp);

    if (list.length === 0) {
      return '<div class="alert alert-info">Brak rozlosowanych tur lub wyników do wyliczenia klasyfikacji indywidualnej.</div>';
    }

    var roundColsTh = '';
    for (var rc = 0; rc < roundsCalc.length; rc++) {
      roundColsTh += '<th class="text-center">Tura ' + escapeHtml(roundsCalc[rc]) + '</th>';
    }

    var rowsHtml = '';
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var p = pMap[item.participantId];
      var tm = p && p.teamId ? tMap[p.teamId] : null;
      var isNkl = item.status === 'nkl' || item.nkl;
      var isExAequo = !!item.exAequo;

      var roundCells = '';
      for (var r = 0; r < roundsCalc.length; r++) {
        var rNum = roundsCalc[r];
        var rData = (item.rounds && (item.rounds[String(rNum)] || item.rounds[rNum])) || null;
        if (!rData && Array.isArray(item.roundBreakdown)) {
          for (var b = 0; b < item.roundBreakdown.length; b++) {
            if (item.roundBreakdown[b].round == rNum) { rData = item.roundBreakdown[b]; break; }
          }
        }
        roundCells += '<td class="text-center mono" style="font-size:12px;">' +
          (rData
            ? '<strong>' + formatPoints(rData.totalSectorPoints !== undefined ? rData.totalSectorPoints : rData.sectorPoints) + '</strong> pkt<br><span class="text-muted">' + formatWeight(rData.finalWeight !== undefined ? rData.finalWeight : rData.weight) + '</span>'
            : '—') +
        '</td>';
      }

      rowsHtml +=
        '<tr class="' + (isNkl ? 'row-nkl' : '') + '">' +
          '<td class="mono fw-700">' +
            (isNkl
              ? '<span class="badge badge-slate" title="' + escapeHtml(item.nklReason || 'Nieklasyfikowany (ZOSW XII.20)') + '">NKL</span>'
              : escapeHtml(item.rank) + (isExAequo ? ' <span class="badge badge-gold" title="Miejsce ex aequo (XII.23)">ex aequo</span>' : '')) +
          '</td>' +
          '<td><strong>' + escapeHtml(p ? fullName(p) : (item.name || item.participantId)) + '</strong>' + (p && p.isReserve ? ' <span class="badge badge-gold">Rez.</span>' : '') + (isNkl && item.nklReason ? '<div class="text-muted" style="font-size:11px;">' + escapeHtml(item.nklReason) + '</div>' : '') + '</td>' +
          '<td>' + (tm ? escapeHtml(tm.name) : '<span class="text-muted">Indywidualny</span>') + '</td>' +
          roundCells +
          '<td class="text-center"><span class="points-pill' + (item.rank === 1 && !isNkl ? ' top-1' : (item.rank === 2 && !isNkl ? ' top-2' : (item.rank === 3 && !isNkl ? ' top-3' : ''))) + '">' + formatPoints(item.totalSectorPoints !== undefined ? item.totalSectorPoints : item.totalPoints) + '</span></td>' +
          '<td class="text-right mono fw-700">' + formatWeight(item.totalWeight) + '</td>' +
          '<td class="text-right mono">' + formatWeight(item.bestRoundWeight !== undefined ? item.bestRoundWeight : item.maxRoundWeight) + '</td>' +
        '</tr>';
    }

    return (
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h3 class="card-title">Klasyfikacja indywidualna (ZOSW XII.19–24)</h3><p class="card-subtitle">Kolejność: suma punktów sektorowych ↑, suma wag ↓, najwyższa waga z jednej tury ↓, ex aequo</p></div>' +
          '<span class="badge badge-sky">Tury wliczone: ' + escapeHtml(roundsCalc.join(', ') || 'brak') + '</span>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="data-table">' +
            '<thead><tr><th>M-ce</th><th>Zawodnik</th><th>Drużyna</th>' + roundColsTh + '<th class="text-center">Suma pkt</th><th class="text-right">Suma wag</th><th class="text-right">Najlepsza tura</th></tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>'
    );
  }

  function renderTeamStandingsView(comp) {
    if (!ZOSW.Scoring || typeof ZOSW.Scoring.calculateOverallStandings !== 'function') {
      return '<div class="alert alert-danger">Moduł punktacji (window.ZOSW.Scoring) nie jest załadowany.</div>';
    }
    var overall = ZOSW.Scoring.calculateOverallStandings(comp);
    var list = (overall && overall.team) || [];
    var roundsCalc = (overall && overall.roundsCalculated) || [];
    var tMap = getTeamMap(comp);

    if (list.length === 0) {
      return '<div class="alert alert-info">Brak drużyn lub wyników do wyliczenia klasyfikacji drużynowej.</div>';
    }

    var roundColsTh = '';
    for (var rc = 0; rc < roundsCalc.length; rc++) {
      roundColsTh += '<th class="text-center">Tura ' + escapeHtml(roundsCalc[rc]) + '</th>';
    }

    var rowsHtml = '';
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var tm = tMap[item.teamId];
      var roundCells = '';
      for (var r = 0; r < roundsCalc.length; r++) {
        var rNum = roundsCalc[r];
        var rData = (item.rounds && (item.rounds[String(rNum)] || item.rounds[rNum])) || null;
        if (!rData && Array.isArray(item.roundBreakdown)) {
          for (var b = 0; b < item.roundBreakdown.length; b++) {
            if (item.roundBreakdown[b].round == rNum) { rData = item.roundBreakdown[b]; break; }
          }
        }
        roundCells += '<td class="text-center mono" style="font-size:12px;">' +
          (rData
            ? '<strong>' + formatPoints(rData.totalSectorPoints !== undefined ? rData.totalSectorPoints : rData.points) + '</strong> pkt<br><span class="text-muted">' + formatWeight(rData.totalWeight !== undefined ? rData.totalWeight : rData.weight) + '</span>'
            : '—') +
        '</td>';
      }

      rowsHtml +=
        '<tr>' +
          '<td class="mono fw-700">' + escapeHtml(item.rank) + (item.exAequo ? ' <span class="badge badge-gold">ex aequo</span>' : '') + '</td>' +
          '<td><strong>' + escapeHtml(tm ? tm.name : (item.teamName || item.teamId)) + '</strong>' + (tm && tm.club ? '<div class="text-muted" style="font-size:11.5px;">' + escapeHtml(tm.club) + '</div>' : '') + '</td>' +
          roundCells +
          '<td class="text-center"><span class="points-pill' + (item.rank === 1 ? ' top-1' : (item.rank === 2 ? ' top-2' : (item.rank === 3 ? ' top-3' : ''))) + '">' + formatPoints(item.totalSectorPoints !== undefined ? item.totalSectorPoints : item.totalPoints) + '</span></td>' +
          '<td class="text-right mono fw-700">' + formatWeight(item.totalWeight) + '</td>' +
          '<td class="text-right mono">' + formatWeight(item.bestRoundWeight !== undefined ? item.bestRoundWeight : item.maxRoundWeight) + '</td>' +
        '</tr>';
    }

    return (
      '<div class="card">' +
        '<div class="card-header">' +
          '<div><h3 class="card-title">Klasyfikacja drużynowa (ZOSW XII.21–23)</h3><p class="card-subtitle">Kolejność: suma punktów sektorowych drużyny ↑, suma wag ↓, najwyższa waga drużyny w jednej turze ↓</p></div>' +
          '<span class="badge badge-teal">Drużyn: ' + list.length + '</span>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="data-table">' +
            '<thead><tr><th>M-ce</th><th>Drużyna</th>' + roundColsTh + '<th class="text-center">Suma pkt</th><th class="text-right">Suma wag</th><th class="text-right">Najlepsza tura</th></tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>'
    );
  }

  function renderStatusBadge(status) {
    if (status === 'dns') return '<span class="badge badge-slate">Nieobecny</span>';
    if (status === 'dsq_round') return '<span class="badge badge-red">DSQ tura</span>';
    if (status === 'dsq_all') return '<span class="badge badge-red">DSQ zawody</span>';
    return '<span class="badge badge-green">OK</span>';
  }

  /* ========================================================================
     TAB 7: Przepisy ZOSW (Cheat-sheet ZOSW Część 3 — 12.09.2026)
     ======================================================================== */
  function renderTabRules() {
    return (
      '<div class="alert alert-info mb-16"><div><strong>Podstawa prawna:</strong> Zasady Organizacji Sportu Wędkarskiego (ZOSW) PZW — <strong>Część 3: Przepisy zawodów w dyscyplinie spławikowej</strong> (tekst jednolity z 12.09.2026 r.). Poniżej zestawienie kluczowych reguł zaimplementowanych w aplikacji.</div></div>' +
      '<div class="rules-grid">' +
        '<div class="rule-card">' +
          '<h3>Kategorie i limity sprzętowe <span class="rule-cite">I.5–7, VI.4, VII.7, VIII.23</span></h3>' +
          '<ul class="rule-list">' +
            '<li><strong>Seniorzy (M 26–54):</strong> wędzisko do 13,0 m, zanęta do 20 l, tura 4 godz.</li>' +
            '<li><strong>Kobiety (16+):</strong> wędzisko do 11,5 m, zanęta do 20 l, tura 4 godz.</li>' +
            '<li><strong>Młodzież U25 (21–25):</strong> wędzisko do 13,0 m, zanęta do 20 l, tura 4 godz.</li>' +
            '<li><strong>Juniorzy U20 (16–20):</strong> wędzisko do 11,5 m, zanęta do 20 l, tura 4 godz.</li>' +
            '<li><strong>Kadeci U15 (do 15):</strong> wędzisko do 10,0 m, zanęta do 15 l, tura 3 godz.</li>' +
            '<li><strong>Seniorzy 55+ / 65+:</strong> wędzisko do 11,5 m, zanęta do 20 l, tura 4 godz.</li>' +
            '<li>Wiek liczony jest rocznikowo: <code>rok zawodów − rok urodzenia</code> (I.6).</li>' +
          '</ul>' +
        '</div>' +

        '<div class="rule-card">' +
          '<h3>Drużyny, sektory i podsektory <span class="rule-cite">III.7–11, V.20–21</span></h3>' +
          '<ul class="rule-list">' +
            '<li><strong>Maks. 1 zawodnik z drużyny w sektorze (III.7):</strong> w każdej turze członkowie jednej drużyny muszą startować w różnych sektorach.</li>' +
            '<li><strong>Ciągła numeracja stanowisk (V.20–21):</strong> sektory A, B, C… z rosnącą numeracją 1..N od początku trasy.</li>' +
            '<li><strong>Podsektory (III.8–9):</strong> sektor dzielony na <code>A1</code> i <code>A2</code>; przy nieparzystej liczbie stanowisk ostatni zawodnik <code>A1</code> jest <em>zawodnikiem bilansującym</em> wliczanym punktacyjnie także w <code>A2</code>.</li>' +
            '<li><strong>Rezerwowy (II.17–20):</strong> może zastąpić zawodnika przed turą lub w jej trakcie.</li>' +
          '</ul>' +
        '</div>' +

        '<div class="rule-card">' +
          '<h3>Losowanie dwuetapowe i stanowiska ★ <span class="rule-cite">IX.1–10</span></h3>' +
          '<ul class="rule-list">' +
            '<li><strong>Dwuetapowość (IX.3):</strong> najpierw losuje się sektory (Etap 1), a dopiero potem numery stanowisk (Etap 2).</li>' +
            '<li><strong>Stanowiska uprzywilejowane ★ (IX.6):</strong> stanowisko nr 1, ostatnie na trasie, oba stanowiska przylegające do strefy neutralnej oraz dodatkowe wskazane przez Sędziego Głównego.</li>' +
            '<li><strong>Zakaz dublowania ★ (IX.7):</strong> żaden zawodnik ani żadna drużyna nie może wylosować stanowiska uprzywilejowanego więcej niż raz w zawodach (wyjątek: kwalifikacje GPP — IX.10).</li>' +
            '<li><strong>Pierwszeństwo losowania (IX.8–9):</strong> od 2. tury osoby/drużyny z wcześniejszym ★ losują jako pierwsze z puli bez stanowisk ★.</li>' +
            '<li><strong>Zakaz powtórki stanowiska:</strong> żaden zawodnik nie może wylosować tego samego numeru stanowiska w kolejnej turze.</li>' +
          '</ul>' +
        '</div>' +

        '<div class="rule-card">' +
          '<h3>Treningi oficjalne <span class="rule-cite">VIII.7–13</span></h3>' +
          '<ul class="rule-list">' +
            '<li><strong>Dzień 1 (nieobowiązkowy):</strong> członkowie jednej drużyny przydzielani są do tego samego sektora.</li>' +
            '<li><strong>Dzień 2 (obowiązkowy):</strong> każda drużyna oraz każdy zawodnik indywidualny musi trenować w <strong>innym sektorze</strong> niż w Dniu 1.</li>' +
            '<li>W kategorii Kobiet przy podziale na półsektory następuje rotacja połówek sektora.</li>' +
          '</ul>' +
        '</div>' +

        '<div class="rule-card">' +
          '<h3>Ważenie, kary i punktacja <span class="rule-cite">XII.1–24, XIII.1–8</span></h3>' +
          '<ul class="rule-list">' +
            '<li><strong>Ryba o wadze 0 g (XII.6):</strong> złowiona ryba niepokazująca masy na wadze otrzymuje <strong>5 g</strong> (5 pkt wagowych).</li>' +
            '<li><strong>Ryba niewymiarowa (XIII.2):</strong> odjęcie <strong>podwójnej wagi (2×)</strong> ryby niewymiarowej od wagi ryb wymiarowych.</li>' +
            '<li><strong>Ryby zabrudzone (XIII.3):</strong> kara <strong>−5%</strong> od wyniku po odjęciu niewymiarowych.</li>' +
            '<li><strong>Remisy (XII.14):</strong> średnia arytmetyczna zajmowanych miejsc (np. 7,5 pkt).</li>' +
            '<li><strong>Brak ryb — 0 pkt (XII.15–16):</strong> 1 zawodnik = ostatnie miejsce w sektorze; kilku = średnia nieobsadzonych miejsc.</li>' +
            '<li><strong>DSQ vs Punkty karne (XII.3–4):</strong> DSQ daje <code>maxSektor + 1</code> i przesuwa niższych o 1 w górę; punkty karne sektorowe (XIII.4–8) dodają się do wyniku bez przesuwania innych.</li>' +
          '</ul>' +
        '</div>' +

        '<div class="rule-card">' +
          '<h3>Klasyfikacja końcowa i NKL <span class="rule-cite">XII.18–24</span></h3>' +
          '<ul class="rule-list">' +
            '<li><strong>Kolejność indywidualna i drużynowa:</strong> 1) najmniejsza suma punktów sektorowych, 2) największa suma wag, 3) najwyższa waga z pojedynczej tury, 4) miejsce <em>ex aequo</em>.</li>' +
            '<li><strong>Brak zawodnika w drużynie (XII.18):</strong> za każde nieobsadzone miejsce drużyna otrzymuje <code>maxLiczebnośćJednostki + 1</code> pkt sektorowych.</li>' +
            '<li><strong>NKL (XII.20):</strong> zawodnik z 0 pkt wagowych we wszystkich turach lub zdyskwalifikowany (DSQ) nie jest klasyfikowany.</li>' +
            '<li><strong>Rezerwowy (XII.24):</strong> startujący tylko w 1 turze klasyfikowany jest na końcu sklasyfikowanych zawodników.</li>' +
          '</ul>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     Modals
     ======================================================================== */
  function renderModal(uiState, comp) {
    var modal = uiState.modal;
    if (!modal) return '';

    var title = '';
    var body = '';
    var sizeClass = modal.type === 'csv-import' ? ' modal-lg' : '';

    if (modal.type === 'new-comp') {
      title = 'Utwórz nowe zawody spławikowe';
      var cats = getCategoriesList();
      var today = new Date().toISOString().slice(0, 10);
      body =
        '<form id="new-comp-form" data-form="create-competition">' +
          '<div class="form-grid">' +
            '<div class="form-group span-2"><label>Nazwa zawodów *</label><input name="name" class="form-control" required placeholder="np. Mistrzostwa Koła PZW nr 1 — Spławik"></div>' +
            '<div class="form-group"><label>Data rozpoczęcia *</label><input name="date" type="date" class="form-control" value="' + today + '" required></div>' +
            '<div class="form-group"><label>Data zakończenia</label><input name="endDate" type="date" class="form-control" value="' + today + '"></div>' +
            '<div class="form-group"><label>Łowisko</label><input name="location" class="form-control" placeholder="np. Zalew Sulejowski"></div>' +
            '<div class="form-group"><label>Organizator</label><input name="organizer" class="form-control" placeholder="np. Zarząd Okręgu PZW"></div>' +
            '<div class="form-group"><label>Okręg PZW</label><input name="district" class="form-control" placeholder="np. Okręg PZW"></div>' +
            '<div class="form-group"><label>Liczba tur</label><select name="roundsCount" class="form-control"><option value="1">1 tura</option><option value="2" selected>2 tury</option><option value="3">3 tury</option></select></div>' +
            '<div class="form-group span-2"><label>Kategoria ZOSW</label><select name="category" class="form-control">' +
              cats.map(function (c) { return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + ' (' + escapeHtml(c.ageDesc) + ')</option>'; }).join('') +
            '</select></div>' +
            '<div class="form-group"><label>Liczba sektorów</label><input name="sectorsCount" type="number" min="1" max="12" value="3" class="form-control"></div>' +
            '<div class="form-group"><label>Stanowisk w sektorze</label><input name="pegsPerSector" type="number" min="2" max="40" value="8" class="form-control"></div>' +
          '</div>' +
          '<div class="modal-footer" style="margin:18px -20px -20px;">' +
            '<button type="button" class="btn btn-outline" data-action="close-modal">Anuluj</button>' +
            '<button type="submit" class="btn btn-primary">Utwórz zawody</button>' +
          '</div>' +
        '</form>';
    } else if (modal.type === 'csv-import') {
      title = 'Import uczestników z pliku CSV';
      var preview = modal.preview || null;
      var previewHtml = '';
      if (preview) {
        previewHtml =
          (preview.errors && preview.errors.length
            ? '<div class="alert alert-warning mt-12"><div><strong>Uwagi parsera:</strong><ul>' + preview.errors.map(function (e) { return '<li>' + escapeHtml(e) + '</li>'; }).join('') + '</ul></div></div>'
            : '') +
          '<div class="mt-12"><strong>Podgląd wierszy do zaimportowania (' + (preview.rows ? preview.rows.length : 0) + '):</strong></div>' +
          '<div class="table-wrap mt-12" style="max-height:220px;overflow-y:auto;border:1px solid #e2e8f0;border-radius:6px;">' +
            '<table class="data-table"><thead><tr><th>Imię</th><th>Nazwisko</th><th>Drużyna</th><th>Rocznik</th><th>Legitymacja</th><th>Koło/Klub</th><th>Rez.</th></tr></thead><tbody>' +
            ((preview.rows || []).map(function (r) {
              return '<tr><td>' + escapeHtml(r.firstName) + '</td><td>' + escapeHtml(r.lastName) + '</td><td>' + escapeHtml(r.teamName || r.team || 'Indywidualny') + '</td><td class="mono">' + escapeHtml(r.birthYear || '—') + '</td><td>' + escapeHtml(r.cardNumber || '—') + '</td><td>' + escapeHtml(r.club || '—') + '</td><td>' + (r.isReserve ? 'Tak' : 'Nie') + '</td></tr>';
            }).join('') || '<tr><td colspan="7" class="text-center text-muted">Brak poprawnych wierszy.</td></tr>') +
            '</tbody></table>' +
          '</div>';
      }

      body =
        '<div class="alert alert-info mb-12"><div>Format kolumn (separator <code>;</code> lub <code>,</code>):<br><code>Imię;Nazwisko;Drużyna;Rok urodzenia;Nr legitymacji;Koło/Klub;Rezerwowy</code></div></div>' +
        '<div class="toolbar">' +
          '<div class="btn-group">' +
            '<label class="btn btn-outline btn-sm" style="cursor:pointer;">' + ICONS.upload + ' Wybierz plik .csv<input type="file" id="csv-file-input" accept=".csv,text/csv,.txt" style="display:none"></label>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="fill-csv-sample">Wstaw przykładowy szablon CSV</button>' +
          '</div>' +
          '<button type="button" class="btn btn-teal btn-sm" data-action="preview-csv">Podgląd CSV</button>' +
        '</div>' +
        '<textarea id="csv-textarea" class="form-control mono" rows="6" placeholder="Jan;Kowalski;PZW Wisła I;1985;PZW-101;Koło nr 1;Nie">' + escapeHtml(modal.csvText || '') + '</textarea>' +
        previewHtml +
        '<div class="modal-footer" style="margin:18px -20px -20px;">' +
          '<button type="button" class="btn btn-outline" data-action="close-modal">Anuluj</button>' +
          '<button type="button" class="btn btn-primary" data-action="commit-csv-import"' + (!(preview && preview.rows && preview.rows.length) ? ' disabled' : '') + '>Zaimportuj (' + ((preview && preview.rows && preview.rows.length) || 0) + ')</button>' +
        '</div>';
    } else if (modal.type === 'edit-team' && comp) {
      var tm = getTeamMap(comp)[modal.id];
      if (!tm) return '';
      title = 'Edytuj drużynę';
      body =
        '<form data-form="update-team" data-id="' + escapeHtml(tm.id) + '">' +
          '<div class="form-grid">' +
            '<div class="form-group span-2"><label>Nazwa drużyny *</label><input name="name" class="form-control" required value="' + escapeHtml(tm.name) + '"></div>' +
            '<div class="form-group"><label>Koło / Klub</label><input name="club" class="form-control" value="' + escapeHtml(tm.club || '') + '"></div>' +
            '<div class="form-group"><label>Kapitan</label><input name="captain" class="form-control" value="' + escapeHtml(tm.captain || '') + '"></div>' +
          '</div>' +
          '<div class="modal-footer" style="margin:18px -20px -20px;">' +
            '<button type="button" class="btn btn-outline" data-action="close-modal">Anuluj</button>' +
            '<button type="submit" class="btn btn-primary">Zapisz zmiany</button>' +
          '</div>' +
        '</form>';
    } else if (modal.type === 'edit-participant' && comp) {
      var pt = getParticipantMap(comp)[modal.id];
      if (!pt) return '';
      title = 'Edytuj uczestnika';
      var tOpts = '<option value="">— Indywidualny —</option>' +
        (comp.teams || []).map(function (t) {
          return '<option value="' + escapeHtml(t.id) + '"' + (pt.teamId === t.id ? ' selected' : '') + '>' + escapeHtml(t.name) + '</option>';
        }).join('');
      body =
        '<form data-form="update-participant" data-id="' + escapeHtml(pt.id) + '">' +
          '<div class="form-grid">' +
            '<div class="form-group"><label>Imię *</label><input name="firstName" class="form-control" required value="' + escapeHtml(pt.firstName) + '"></div>' +
            '<div class="form-group"><label>Nazwisko *</label><input name="lastName" class="form-control" required value="' + escapeHtml(pt.lastName) + '"></div>' +
            '<div class="form-group"><label>Drużyna</label><select name="teamId" class="form-control">' + tOpts + '</select></div>' +
            '<div class="form-group"><label>Rok urodzenia</label><input name="birthYear" type="number" min="1920" max="2025" class="form-control" value="' + escapeHtml(pt.birthYear || '') + '"></div>' +
            '<div class="form-group"><label>Nr legitymacji PZW</label><input name="cardNumber" class="form-control" value="' + escapeHtml(pt.cardNumber || '') + '"></div>' +
            '<div class="form-group"><label>Koło / Klub</label><input name="club" class="form-control" value="' + escapeHtml(pt.club || '') + '"></div>' +
          '</div>' +
          '<div class="mt-12">' +
            '<label style="display:inline-flex;align-items:center;gap:8px;font-weight:600;cursor:pointer;">' +
              '<input type="checkbox" name="isReserve"' + (pt.isReserve ? ' checked' : '') + '> Zawodnik rezerwowy' +
            '</label>' +
          '</div>' +
          '<div class="modal-footer" style="margin:18px -20px -20px;">' +
            '<button type="button" class="btn btn-outline" data-action="close-modal">Anuluj</button>' +
            '<button type="submit" class="btn btn-primary">Zapisz zmiany</button>' +
          '</div>' +
        '</form>';
    } else if (modal.type === 'substitution' && comp) {
      title = 'Dodaj zastępstwo zawodnika rezerwowego (ZOSW II.17–20)';
      var starters = (comp.participants || []).filter(function (p) { return p.active !== false && !p.isReserve; });
      var reserves = (comp.participants || []).filter(function (p) { return p.active !== false && p.isReserve; });
      body =
        '<form data-form="add-substitution">' +
          (reserves.length === 0 ? '<div class="alert alert-warning mb-12">Brak uczestników oznaczonych jako <strong>Rezerwowy</strong>. Najpierw dodaj zawodnika rezerwowego.</div>' : '') +
          '<div class="form-grid">' +
            '<div class="form-group"><label>Tura</label><select name="round" class="form-control">' + renderNumberOptions(1, comp.roundsCount || 2, 1) + '</select></div>' +
            '<div class="form-group"><label>Moment zastępstwa</label><select name="duringRound" class="form-control"><option value="false">Przed rozpoczęciem tury (II.17)</option><option value="true">W trakcie trwania tury (II.19)</option></select></div>' +
            '<div class="form-group"><label>Zastępowany zawodnik *</label><select name="outParticipantId" class="form-control" required>' +
              starters.map(function (p) { return '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(fullName(p)) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="form-group"><label>Wchodzący rezerwowy *</label><select name="inParticipantId" class="form-control" required>' +
              reserves.map(function (p) { return '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(fullName(p)) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="form-group span-2"><label>Uwagi sędziego</label><input name="note" class="form-control" placeholder="np. Kontuzja przed turą 2"></div>' +
          '</div>' +
          '<div class="modal-footer" style="margin:18px -20px -20px;">' +
            '<button type="button" class="btn btn-outline" data-action="close-modal">Anuluj</button>' +
            '<button type="submit" class="btn btn-primary"' + (reserves.length === 0 || starters.length === 0 ? ' disabled' : '') + '>Zapisz zastępstwo</button>' +
          '</div>' +
        '</form>';
    }

    return (
      '<div class="modal-backdrop" data-action="modal-backdrop">' +
        '<div class="modal-dialog' + sizeClass + '" role="dialog" aria-modal="true">' +
          '<div class="modal-header">' +
            '<h3>' + escapeHtml(title) + '</h3>' +
            '<button type="button" class="modal-close" data-action="close-modal" aria-label="Zamknij">×</button>' +
          '</div>' +
          '<div class="modal-body">' + body + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function formatTimestamp(ts) {
    if (!ts) return '';
    try {
      var d = new Date(ts);
      if (isNaN(d.getTime())) return String(ts);
      return d.toLocaleString('pl-PL');
    } catch (e) {
      return String(ts);
    }
  }

  function renderToasts(uiState) {
    var list = (uiState && uiState.toasts) || [];
    if (list.length === 0) return '';
    return '<div class="toast-container">' +
      list.map(function (t) {
        return '<div class="toast toast-' + escapeHtml(t.kind || 'info') + '">' + escapeHtml(t.message) + '</div>';
      }).join('') +
    '</div>';
  }

  /* ========================================================================
     Root Render Function
     ======================================================================== */
  function renderApp(state, uiState) {
    var comp = (ZOSW.Store && typeof ZOSW.Store.getActiveCompetition === 'function')
      ? ZOSW.Store.getActiveCompetition(state)
      : null;

    var mainHtml = '';
    if (uiState.activeTab === 'przepisy') {
      mainHtml = renderTabRules();
    } else if (uiState.activeTab === 'history') {
      mainHtml = (ZOSW.HistoryUI && typeof ZOSW.HistoryUI.renderTab === 'function')
        ? ZOSW.HistoryUI.renderTab(state, comp, uiState)
        : '<div class="alert alert-warning">Moduł Historia 2026 (<code>js/history-ui.js</code>) nie został załadowany.</div>';
    } else if (!comp) {
      mainHtml = renderEmptyState();
    } else if (uiState.activeTab === 'zawody') {
      mainHtml = renderTabCompetitions(state, comp);
    } else if (uiState.activeTab === 'uczestnicy') {
      mainHtml = renderTabParticipants(comp, uiState);
    } else if (uiState.activeTab === 'sektory') {
      mainHtml = renderTabSectors(comp);
    } else if (uiState.activeTab === 'treningi') {
      mainHtml = renderTabTraining(comp);
    } else if (uiState.activeTab === 'losowanie') {
      mainHtml = renderTabDraws(comp, uiState);
    } else if (uiState.activeTab === 'wyniki') {
      mainHtml = renderTabResults(comp, uiState);
    } else {
      mainHtml = renderTabCompetitions(state, comp);
    }

    return (
      '<div class="app-shell">' +
        renderTopHeader(state, comp, uiState) +
        renderNavigation(comp, uiState) +
        '<main class="main-content">' + mainHtml + '</main>' +
        '<footer class="app-footer">' +
          '<span>System organizacji zawodów spławikowych PZW • ZOSW Część 3 (12.09.2026)</span>' +
          '<span>Praca lokalna offline (Chrome <code>file://</code>) • Dane przechowywane w przeglądarce</span>' +
        '</footer>' +
        renderModal(uiState, comp) +
        renderToasts(uiState) +
      '</div>'
    );
  }

  ZOSW.UI = {
    escapeHtml: escapeHtml,
    formatWeight: formatWeight,
    formatPoints: formatPoints,
    getCategoryInfo: getCategoryInfo,
    getCategoriesList: getCategoriesList,
    renderShorelineMap: renderShorelineMap,
    renderApp: renderApp
  };
})(window);
