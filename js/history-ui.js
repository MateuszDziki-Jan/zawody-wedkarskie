/* ==========================================================================
   ZOSW Spławik — Historia 2026 (GKS PZW) UI Module (window.ZOSW.HistoryUI)
   100% file:// compatible classic script, zero external dependencies
   ========================================================================== */
(function (global) {
  'use strict';

  var ZOSW = (global.ZOSW = global.ZOSW || {});

  var DEFAULT_GROUPS = [
    { id: 'gpx2026', label: 'Końcowe klasyfikacje GPX 2026' },
    { id: 'kadra2027', label: 'Klasyfikacja do kadry 2027' },
    { id: 'kadra2026', label: 'Klasyfikacja do kadry 2026' },
    { id: 'mp2026', label: 'Mistrzostwa Polski 2026' },
    { id: 'kwalifikacje2027', label: 'Kwalifikacje do GPP 2027 (II Liga)' }
  ];

  var GROUP_SHORT_LABELS = {
    gpx2026: 'GPX 2026',
    kadra2027: 'Kadra 2027',
    kadra2026: 'Kadra 2026',
    mp2026: 'MP 2026',
    kwalifikacje2027: 'Kwalifikacje GPP 2027'
  };

  var GROUP_BADGE_CLASS = {
    gpx2026: 'badge-sky',
    kadra2027: 'badge-teal',
    kadra2026: 'badge-navy',
    mp2026: 'badge-gold',
    kwalifikacje2027: 'badge-green'
  };

  var STANDARD_CATEGORIES = [
    { id: 'druzynowa', shortLabel: 'Drużynowa', fullLabel: 'Drużynowa' },
    { id: 'seniorzy', shortLabel: 'Seniorzy', fullLabel: 'Seniorzy' },
    { id: 'kobiety', shortLabel: 'Kobiety', fullLabel: 'Kobiety' },
    { id: 'u25', shortLabel: 'U25', fullLabel: 'Młodzież U25' },
    { id: 'u20', shortLabel: 'U20', fullLabel: 'Juniorzy U20' },
    { id: 'u15', shortLabel: 'U15', fullLabel: 'Kadeci U15' },
    { id: 'seniorzy55', shortLabel: '55+', fullLabel: 'Seniorzy 55+' },
    { id: 'seniorzy65', shortLabel: '65+', fullLabel: 'Seniorzy 65+' },
    { id: 'niepelnosprawni', shortLabel: 'Niepełnosprawni', fullLabel: 'Niepełnosprawni' }
  ];

  var POLISH_FIRST_NAMES = (function () {
    var list = [
      'adam', 'adrian', 'agata', 'agnieszka', 'alan', 'albert', 'aleksander', 'aleksandra',
      'alicja', 'amelia', 'andrzej', 'aneta', 'angelika', 'anita', 'anna', 'antoni', 'antonina',
      'arkadiusz', 'artur', 'barbara', 'bartlomiej', 'bartosz', 'beata', 'bernard', 'blanka',
      'blazej', 'bogdan', 'bogumil', 'boguslaw', 'bozena', 'bronislaw', 'bruno', 'celina',
      'cezary', 'czeslaw', 'dagmara', 'damian', 'daniel', 'danuta', 'daria', 'dariusz', 'dawid',
      'dominik', 'dominika', 'dorota', 'edyta', 'edward', 'elzbieta', 'emil', 'emilia', 'eryk',
      'eugeniusz', 'ewa', 'ewelina', 'fabian', 'feliks', 'filip', 'franciszek', 'gabriel',
      'gabriela', 'grazyna', 'grzegorz', 'halina', 'hanna', 'helena', 'henryk', 'hubert',
      'ida', 'iga', 'ignacy', 'igor', 'ilona', 'irena', 'ireneusz', 'iwona', 'izabela',
      'izabella', 'jacek', 'jadwiga', 'jagoda', 'jakub', 'jan', 'janina', 'janusz', 'jaroslaw',
      'jerzy', 'joanna', 'jolanta', 'jozef', 'julia', 'julian', 'julita', 'justyna', 'kacper',
      'kaja', 'kajetan', 'kamil', 'kamila', 'karol', 'karolina', 'katarzyna', 'kazimierz',
      'kinga', 'klara', 'klaudia', 'konrad', 'kornel', 'kornelia', 'krystian', 'krystyna',
      'krzysztof', 'ksawery', 'laura', 'lech', 'lena', 'leon', 'leszek', 'lidia', 'liliana',
      'lucja', 'lucjan', 'lukasz', 'maciej', 'magda', 'magdalena', 'maja', 'maksymilian',
      'malgorzata', 'malwina', 'marcel', 'marcelina', 'marcin', 'marek', 'maria', 'marian',
      'mariola', 'mariusz', 'marlena', 'marta', 'martyna', 'marzena', 'mateusz', 'maurycy',
      'michal', 'michalina', 'mieczyslaw', 'mikolaj', 'milan', 'milena', 'milosz', 'miroslaw',
      'miroslawa', 'monika', 'nadia', 'natalia', 'natasza', 'nikodem', 'nikola', 'nina',
      'norbert', 'olaf', 'olek', 'olga', 'olivier', 'oliwer', 'oliwia', 'oskar', 'patrycja',
      'patryk', 'paulina', 'pawel', 'piotr', 'pola', 'przemyslaw', 'radek', 'radoslaw', 'rafal',
      'regina', 'remigiusz', 'renata', 'robert', 'roksana', 'roman', 'rozalia', 'ryszard',
      'sabina', 'sandra', 'sara', 'sebastian', 'sergiusz', 'seweryn', 'slawomir', 'sofia',
      'sonia', 'stanislaw', 'stanislawa', 'stefan', 'sylwia', 'sylwester', 'szymon', 'tadeusz',
      'tamara', 'teresa', 'tobiasz', 'tomasz', 'tymon', 'tymoteusz', 'urszula', 'waclaw',
      'waldemar', 'wanda', 'weronika', 'wieslaw', 'wieslawa', 'wiktor', 'wiktoria', 'wioletta',
      'witold', 'wladyslaw', 'wlodzimierz', 'wojciech', 'zbigniew', 'zdzislaw', 'zenon',
      'zofia', 'zuzanna', 'zygmunt'
    ];
    var map = {};
    for (var i = 0; i < list.length; i++) {
      map[list[i]] = true;
    }
    return map;
  })();

  /* ========================================================================
     Helpers: escaping, Polish folding, parsing, sorting, name splitting
     ======================================================================== */
  function escapeHtml(val) {
    if (ZOSW.UI && typeof ZOSW.UI.escapeHtml === 'function') {
      return ZOSW.UI.escapeHtml(val);
    }
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeExternalUrl(url) {
    if (!url) return '';
    var s = String(url).trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function foldPolish(str) {
    if (str === null || str === undefined) return '';
    var s = String(str).toLowerCase();
    var map = {
      'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n',
      'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z'
    };
    s = s.replace(/[ąćęłńóśźż]/g, function (ch) { return map[ch] || ch; });
    if (typeof s.normalize === 'function') {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  function matchesTokenQuery(haystackFolded, queryRaw) {
    var q = foldPolish(queryRaw);
    if (!q) return true;
    var tokens = q.split(' ');
    for (var i = 0; i < tokens.length; i++) {
      if (tokens[i] && haystackFolded.indexOf(tokens[i]) === -1) {
        return false;
      }
    }
    return true;
  }

  function getCellValue(row, key) {
    if (!row || !key) return null;
    if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
      return row[key];
    }
    if (row.extra && row.extra[key] !== undefined && row.extra[key] !== null && row.extra[key] !== '') {
      return row.extra[key];
    }
    return null;
  }

  function isNonRankedMarker(val) {
    if (val === null || val === undefined) return true;
    var s = String(val).trim();
    if (!s) return true;
    return /^(nkl|dsq|dns|dnf|pk|—|-|brak)$/i.test(s);
  }

  function parseNumericValue(val) {
    if (val === null || val === undefined) return null;
    if (typeof val === 'number') {
      return isFinite(val) ? val : null;
    }
    var s = String(val).trim();
    if (!s || isNonRankedMarker(s)) return null;
    // Handle patterns like "1.", "12 340", "12 340 g", "14,5 pkt", "1 ex"
    var cleaned = s
      .replace(/\u00a0/g, ' ')
      .replace(/\s*(pkt\.?|g|kg|zł|m\.?)\s*$/i, '')
      .replace(/\.$/, '')
      .replace(/\s+ex\.?$/i, '')
      .replace(/\s+/g, '')
      .replace(',', '.');
    if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
      var n = parseFloat(cleaned);
      return isFinite(n) ? n : null;
    }
    return null;
  }

  function formatDisplayValue(val, col) {
    if (val === null || val === undefined || val === '') return '—';
    if (typeof val === 'number' && isFinite(val)) {
      if (col && col.key === 'rank') return String(val);
      return val.toLocaleString('pl-PL');
    }
    return String(val);
  }

  function toTitleWord(word) {
    if (!word) return '';
    return word.split('-').map(function (part) {
      if (!part) return '';
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    }).join('-');
  }

  function isAllUpperToken(tok) {
    if (!tok || tok.length < 2) return false;
    return tok === tok.toUpperCase() && tok !== tok.toLowerCase();
  }

  function splitPolishName(rawName) {
    var clean = String(rawName || '').replace(/\s+/g, ' ').trim();
    if (!clean) return { firstName: '', lastName: '' };

    // Handle "Nazwisko, Imię"
    if (clean.indexOf(',') !== -1) {
      var commaParts = clean.split(',');
      var lnC = commaParts[0].trim();
      var fnC = commaParts.slice(1).join(' ').trim();
      return {
        firstName: fnC || lnC,
        lastName: isAllUpperToken(lnC) ? toTitleWord(lnC) : lnC
      };
    }

    var parts = clean.split(' ');
    if (parts.length === 1) {
      var single = isAllUpperToken(parts[0]) ? toTitleWord(parts[0]) : parts[0];
      return { firstName: '', lastName: single };
    }

    var firstTok = parts[0];
    var lastTok = parts[parts.length - 1];

    // 1. ALL-CAPS surname at start: "KOWALSKI Jan" or "KOWALSKI-NOWAK Jan"
    if (isAllUpperToken(firstTok) && !isAllUpperToken(lastTok)) {
      return {
        lastName: toTitleWord(firstTok),
        firstName: parts.slice(1).join(' ')
      };
    }

    // 2. ALL-CAPS surname at end: "Jan KOWALSKI"
    if (isAllUpperToken(lastTok) && !isAllUpperToken(firstTok)) {
      return {
        firstName: parts.slice(0, -1).join(' '),
        lastName: toTitleWord(lastTok)
      };
    }

    var firstFold = foldPolish(firstTok);
    var lastFold = foldPolish(lastTok);
    var firstIsGiven = !!POLISH_FIRST_NAMES[firstFold];
    var lastIsGiven = !!POLISH_FIRST_NAMES[lastFold];

    // 3. First token is a known Polish given name and last is not -> "Imię Nazwisko"
    if (firstIsGiven && !lastIsGiven) {
      return {
        firstName: firstTok,
        lastName: parts.slice(1).join(' ')
      };
    }

    // 4. Last token is a known Polish given name and first is not -> "Nazwisko Imię"
    if (lastIsGiven && !firstIsGiven) {
      return {
        lastName: parts.slice(0, -1).join(' '),
        firstName: lastTok
      };
    }

    // 5. Surname suffix heuristic on first token
    if (/(ski|ska|cki|cka|dzki|dzka|wicz|czyk|czak|iak|owicz|ewicz)$/i.test(firstFold)) {
      return {
        lastName: firstTok,
        firstName: parts.slice(1).join(' ')
      };
    }
    if (/(ski|ska|cki|cka|dzki|dzka|wicz|czyk|czak|iak|owicz|ewicz)$/i.test(lastFold)) {
      return {
        firstName: parts.slice(0, -1).join(' '),
        lastName: lastTok
      };
    }

    // 6. Standard PZW default: "Nazwisko Imię"
    return {
      lastName: firstTok,
      firstName: parts.slice(1).join(' ')
    };
  }

  function canonicalPersonKey(name) {
    var f = foldPolish(name);
    if (!f) return '';
    var tokens = f.split(' ').filter(Boolean).sort();
    return tokens.join(' ');
  }

  function getHistoryData() {
    var d = ZOSW.History2026;
    if (!d || typeof d !== 'object') {
      return {
        available: false,
        sourceUrl: 'https://gks.pzw.pl/sport/wyniki-i-klasyfikacje-gpp-i-mp/dyscyplina-splawikowa-2026',
        fetchedDate: '',
        groups: DEFAULT_GROUPS,
        classifications: [],
        pdfCatalog: []
      };
    }
    return {
      available: true,
      sourceUrl: d.sourceUrl || 'https://gks.pzw.pl/sport/wyniki-i-klasyfikacje-gpp-i-mp/dyscyplina-splawikowa-2026',
      fetchedDate: d.fetchedDate || '',
      groups: Array.isArray(d.groups) && d.groups.length > 0 ? d.groups : DEFAULT_GROUPS,
      classifications: Array.isArray(d.classifications) ? d.classifications : [],
      pdfCatalog: Array.isArray(d.pdfCatalog) ? d.pdfCatalog : []
    };
  }

  function getDefaultHistoryState() {
    return {
      subview: 'tables',
      groupFilter: 'all',
      categoryFilter: 'all',
      selectedClassificationId: null,
      tableSearch: '',
      highlightName: '',
      sortKey: 'rank',
      sortDir: 'asc',
      globalSearch: '',
      globalTypeFilter: 'all',
      globalGroupFilter: 'all',
      catalogSearch: '',
      catalogMode: 'all'
    };
  }

  function ensureHistoryState(uiState) {
    if (!uiState) return getDefaultHistoryState();
    if (!uiState.history || typeof uiState.history !== 'object') {
      uiState.history = getDefaultHistoryState();
    }
    return uiState.history;
  }

  function getGroupLabel(data, groupId) {
    for (var i = 0; i < data.groups.length; i++) {
      if (data.groups[i].id === groupId) return data.groups[i].label;
    }
    return groupId || 'Inne';
  }

  function getGroupShortLabel(data, groupId) {
    if (GROUP_SHORT_LABELS[groupId]) return GROUP_SHORT_LABELS[groupId];
    return getGroupLabel(data, groupId);
  }

  function getGroupBadgeClass(groupId) {
    return GROUP_BADGE_CLASS[groupId] || 'badge-slate';
  }

  function getCategoryShortLabel(catId, fallbackLabel) {
    for (var i = 0; i < STANDARD_CATEGORIES.length; i++) {
      if (STANDARD_CATEGORIES[i].id === catId) return STANDARD_CATEGORIES[i].shortLabel;
    }
    return fallbackLabel || catId || 'Inna';
  }

  function getColumnsForClassification(cls) {
    if (cls && Array.isArray(cls.columns) && cls.columns.length > 0) {
      return cls.columns;
    }
    return [
      { key: 'rank', label: 'M-ce', numeric: true },
      { key: 'name', label: cls && cls.type === 'team' ? 'Drużyna' : 'Zawodnik' },
      { key: 'club', label: 'Okręg / Klub' },
      { key: 'points', label: 'Punkty', numeric: true },
      { key: 'weight', label: 'Waga', numeric: true }
    ];
  }

  function isColumnNumeric(col) {
    if (!col) return false;
    if (col.numeric === true) return true;
    return col.key === 'rank' || col.key === 'points' || col.key === 'weight';
  }

  function findClassificationById(data, id) {
    if (!id) return null;
    for (var i = 0; i < data.classifications.length; i++) {
      if (data.classifications[i].id === id) return data.classifications[i];
    }
    return null;
  }

  /* ========================================================================
     Cached Global Index (profiles across all classifications)
     ======================================================================== */
  var cachedIndexRef = null;
  var cachedIndexResult = null;

  function getGlobalIndex(data) {
    if (cachedIndexRef === data.classifications && cachedIndexResult) {
      return cachedIndexResult;
    }

    var totalRows = 0;
    var entitiesByKey = {};
    var entities = [];

    for (var ci = 0; ci < data.classifications.length; ci++) {
      var cls = data.classifications[ci];
      var rows = Array.isArray(cls.rows) ? cls.rows : [];
      var clsType = cls.type === 'team' ? 'team' : 'individual';

      for (var ri = 0; ri < rows.length; ri++) {
        var row = rows[ri];
        totalRows++;
        var nameStr = String(getCellValue(row, 'name') || '').trim();
        if (!nameStr) continue;
        var clubStr = String(getCellValue(row, 'club') || '').trim();
        var rankVal = getCellValue(row, 'rank');
        var rankNum = parseNumericValue(rankVal);
        var pointsVal = getCellValue(row, 'points');
        var weightVal = getCellValue(row, 'weight');

        var entityKey = clsType + '|' + (clsType === 'individual' ? canonicalPersonKey(nameStr) : foldPolish(nameStr));
        var entity = entitiesByKey[entityKey];
        if (!entity) {
          entity = {
            key: entityKey,
            type: clsType,
            name: nameStr,
            clubs: [],
            clubSet: {},
            appearances: [],
            medals: { gold: 0, silver: 0, bronze: 0 },
            bestRank: Infinity,
            searchHaystack: ''
          };
          entitiesByKey[entityKey] = entity;
          entities.push(entity);
        }

        // Prefer mixed-case display name over ALL-CAPS if encountered
        if (entity.name === entity.name.toUpperCase() && nameStr !== nameStr.toUpperCase()) {
          entity.name = nameStr;
        }

        if (clubStr) {
          var cf = foldPolish(clubStr);
          if (!entity.clubSet[cf]) {
            entity.clubSet[cf] = true;
            entity.clubs.push(clubStr);
          }
        }

        if (rankNum !== null && rankNum >= 1 && !isNonRankedMarker(rankVal)) {
          if (rankNum < entity.bestRank) entity.bestRank = rankNum;
          if (rankNum === 1) entity.medals.gold++;
          else if (rankNum === 2) entity.medals.silver++;
          else if (rankNum === 3) entity.medals.bronze++;
        }

        entity.appearances.push({
          clsId: cls.id,
          clsTitle: cls.title,
          clsSubtitle: cls.subtitle || '',
          group: cls.group,
          category: cls.category,
          categoryLabel: cls.categoryLabel || getCategoryShortLabel(cls.category),
          type: clsType,
          pdfUrl: cls.pdfUrl || '',
          rank: rankVal,
          rankNum: rankNum,
          name: nameStr,
          club: clubStr,
          points: pointsVal,
          weight: weightVal,
          rowIndex: ri
        });
      }
    }

    for (var ei = 0; ei < entities.length; ei++) {
      var ent = entities[ei];
      var hayParts = [ent.name, ent.clubs.join(' ')];
      for (var ai = 0; ai < ent.appearances.length; ai++) {
        hayParts.push(ent.appearances[ai].clsTitle);
        hayParts.push(ent.appearances[ai].categoryLabel);
      }
      ent.searchHaystack = foldPolish(hayParts.join(' '));
      ent.appearances.sort(function (a, b) {
        var ra = a.rankNum !== null ? a.rankNum : 999999;
        var rb = b.rankNum !== null ? b.rankNum : 999999;
        if (ra !== rb) return ra - rb;
        return a.clsTitle.localeCompare(b.clsTitle, 'pl');
      });
    }

    // Default spotlight order: most appearances, then medals, then best rank
    entities.sort(function (a, b) {
      if (b.appearances.length !== a.appearances.length) {
        return b.appearances.length - a.appearances.length;
      }
      var ma = a.medals.gold * 100 + a.medals.silver * 10 + a.medals.bronze;
      var mb = b.medals.gold * 100 + b.medals.silver * 10 + b.medals.bronze;
      if (mb !== ma) return mb - ma;
      if (a.bestRank !== b.bestRank) return a.bestRank - b.bestRank;
      return a.name.localeCompare(b.name, 'pl');
    });

    cachedIndexRef = data.classifications;
    cachedIndexResult = {
      totalRows: totalRows,
      entities: entities,
      entitiesByKey: entitiesByKey
    };
    return cachedIndexResult;
  }

  /* ========================================================================
     Competition Import & Duplicate Check Helpers
     ======================================================================== */
  function isEntityInCompetition(comp, type, name) {
    if (!comp || !name) return false;
    if (type === 'team') {
      var targetTeam = foldPolish(name);
      var teams = comp.teams || [];
      for (var t = 0; t < teams.length; t++) {
        if (foldPolish(teams[t].name) === targetTeam) return true;
      }
      return false;
    }

    var targetKey = canonicalPersonKey(name);
    var parts = comp.participants || [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var pKey = canonicalPersonKey((p.lastName || '') + ' ' + (p.firstName || ''));
      if (pKey && pKey === targetKey) return true;
    }
    return false;
  }

  function importEntityToCompetition(ctx, type, name, club) {
    var comp = ctx.comp;
    if (!comp) {
      ctx.showToast('Najpierw utwórz lub wybierz aktywne zawody (albo kliknij „Załaduj przykładowe zawody”), aby dodać wpis.', 'warning');
      return false;
    }
    if (!ZOSW.Store) {
      ctx.showToast('Moduł zapisu (ZOSW.Store) nie jest dostępny.', 'error');
      return false;
    }

    var cleanName = String(name || '').replace(/\s+/g, ' ').trim();
    var cleanClub = String(club || '').replace(/\s+/g, ' ').trim();
    if (!cleanName) {
      ctx.showToast('Brak nazwy do zaimportowania.', 'warning');
      return false;
    }

    if (typeof ctx.ensureCompetitionStructure === 'function') {
      ctx.ensureCompetitionStructure(comp);
    }

    if (type === 'team') {
      if (isEntityInCompetition(comp, 'team', cleanName)) {
        ctx.showToast('Drużyna „' + cleanName + '” jest już dodana w aktywnych zawodach.', 'warning');
        return false;
      }
      if (typeof ZOSW.Store.addTeam !== 'function') {
        ctx.showToast('Funkcja dodawania drużyny nie jest dostępna.', 'error');
        return false;
      }
      ZOSW.Store.addTeam(ctx.state, comp.id, {
        name: cleanName,
        club: cleanClub,
        captain: ''
      });
      ctx.markSaved();
      ctx.render();
      ctx.showToast('Dodano drużynę „' + cleanName + '” do zawodów: ' + comp.name, 'success');
      return true;
    }

    // Individual angler
    if (isEntityInCompetition(comp, 'individual', cleanName)) {
      ctx.showToast('Zawodnik „' + cleanName + '” jest już zapisany w aktywnych zawodach.', 'warning');
      return false;
    }
    if (typeof ZOSW.Store.addParticipant !== 'function') {
      ctx.showToast('Funkcja dodawania uczestnika nie jest dostępna.', 'error');
      return false;
    }

    var split = splitPolishName(cleanName);
    ZOSW.Store.addParticipant(ctx.state, comp.id, {
      firstName: split.firstName,
      lastName: split.lastName,
      club: cleanClub,
      teamId: null,
      birthYear: null,
      cardNumber: '',
      isReserve: false,
      confirmed: true,
      active: true
    });
    ctx.markSaved();
    ctx.render();
    var displayAdded = (split.lastName ? split.lastName + ' ' : '') + (split.firstName || '');
    ctx.showToast('Dodano zawodnika „' + displayAdded.trim() + '” do zawodów: ' + comp.name, 'success');
    return true;
  }

  /* ========================================================================
     Rendering Helpers
     ======================================================================== */
  function renderRankBadge(rankVal) {
    if (rankVal === null || rankVal === undefined || String(rankVal).trim() === '') {
      return '<span class="text-muted">—</span>';
    }
    var raw = String(rankVal).trim();
    if (/^dsq$/i.test(raw)) {
      return '<span class="badge badge-red">DSQ</span>';
    }
    if (/^(nkl|dns|dnf)$/i.test(raw)) {
      return '<span class="badge badge-slate">' + escapeHtml(raw.toUpperCase()) + '</span>';
    }
    var num = parseNumericValue(raw);
    if (num === 1) {
      return '<span class="medal-badge medal-1" title="1. miejsce">🥇 1</span>';
    }
    if (num === 2) {
      return '<span class="medal-badge medal-2" title="2. miejsce">🥈 2</span>';
    }
    if (num === 3) {
      return '<span class="medal-badge medal-3" title="3. miejsce">🥉 3</span>';
    }
    return '<span class="mono fw-700">' + escapeHtml(raw) + '</span>';
  }

  function renderHeaderAndKpi(data, index, hState, comp) {
    var sourceHref = safeExternalUrl(data.sourceUrl);
    var pdfCount = data.pdfCatalog.length;
    var clsCount = data.classifications.length;

    return (
      '<div class="card history-hero-card mb-16">' +
        '<div class="history-hero-inner">' +
          '<div>' +
            '<div class="history-hero-eyebrow">Oficjalne archiwum GKS PZW' + (data.fetchedDate ? ' • Stan danych: ' + escapeHtml(data.fetchedDate) : '') + '</div>' +
            '<h1 class="history-hero-title">Historia klasyfikacji GKS PZW — Spławik 2026</h1>' +
            '<p class="history-hero-desc">Końcowe klasyfikacje GPX 2026, rankingi do kadry narodowej 2026/2027, wyniki Mistrzostw Polski 2026 oraz kwalifikacji do GPP 2027 — z sortowaniem, profilem zawodnika i szybkim importem do Twoich zawodów.</p>' +
          '</div>' +
          '<div class="history-hero-actions">' +
            (sourceHref
              ? '<a href="' + escapeHtml(sourceHref) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Źródło: gks.pzw.pl ↗</a>'
              : '') +
            (comp
              ? '<span class="badge badge-teal">Aktywne zawody: ' + escapeHtml(comp.name) + '</span>'
              : '<span class="badge badge-gold">Brak aktywnych zawodów — przeglądanie offline</span>') +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="kpi-grid">' +
        '<div class="kpi-card"><div class="kpi-label">Sparsowane klasyfikacje</div><div class="kpi-value">' + clsCount + '</div><div class="kpi-detail">w ' + data.groups.length + ' oficjalnych grupach</div></div>' +
        '<div class="kpi-card kpi-teal"><div class="kpi-label">Pozycje w tabelach</div><div class="kpi-value">' + index.totalRows.toLocaleString('pl-PL') + '</div><div class="kpi-detail">wyniki indywidualne i drużynowe</div></div>' +
        '<div class="kpi-card kpi-navy"><div class="kpi-label">Zawodnicy i drużyny</div><div class="kpi-value">' + index.entities.length.toLocaleString('pl-PL') + '</div><div class="kpi-detail">zindeksowane profile 2026/2027</div></div>' +
        '<div class="kpi-card kpi-gold"><div class="kpi-label">Katalog PDF (gks.pzw.pl)</div><div class="kpi-value">' + pdfCount + '</div><div class="kpi-detail">oryginalne protokoły i klasyfikacje</div></div>' +
      '</div>' +

      '<div class="toolbar">' +
        '<div class="subtabs" role="tablist" aria-label="Widoki sekcji Historia 2026">' +
          '<button type="button" class="subtab-btn' + (hState.subview === 'tables' ? ' active' : '') + '" data-action="history-switch-subview" data-subview="tables">Klasyfikacje (tabele) <span class="nav-badge">' + clsCount + '</span></button>' +
          '<button type="button" class="subtab-btn' + (hState.subview === 'search' ? ' active' : '') + '" data-action="history-switch-subview" data-subview="search">Wyszukiwarka zawodnika / drużyny</button>' +
          '<button type="button" class="subtab-btn' + (hState.subview === 'catalog' ? ' active' : '') + '" data-action="history-switch-subview" data-subview="catalog">Katalog ' + (pdfCount || 42) + ' PDF-ów (gks.pzw.pl)</button>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-VIEW 1: Klasyfikacje (interaktywne tabele)
     ======================================================================== */
  function getFilteredClassifications(data, hState) {
    var list = [];
    for (var i = 0; i < data.classifications.length; i++) {
      var c = data.classifications[i];
      if (hState.groupFilter !== 'all' && c.group !== hState.groupFilter) continue;
      if (hState.categoryFilter !== 'all' && c.category !== hState.categoryFilter) continue;
      list.push(c);
    }
    return list;
  }

  function getAvailableCategories(data, groupFilter) {
    var counts = {};
    var extraCats = [];
    var seenExtra = {};
    for (var i = 0; i < data.classifications.length; i++) {
      var c = data.classifications[i];
      if (groupFilter !== 'all' && c.group !== groupFilter) continue;
      counts[c.category] = (counts[c.category] || 0) + 1;
      var isStd = STANDARD_CATEGORIES.some(function (sc) { return sc.id === c.category; });
      if (!isStd && c.category && !seenExtra[c.category]) {
        seenExtra[c.category] = true;
        extraCats.push({ id: c.category, shortLabel: c.categoryLabel || c.category, fullLabel: c.categoryLabel || c.category });
      }
    }
    var result = [];
    var allCats = STANDARD_CATEGORIES.concat(extraCats);
    for (var j = 0; j < allCats.length; j++) {
      result.push({
        id: allCats[j].id,
        shortLabel: allCats[j].shortLabel,
        fullLabel: allCats[j].fullLabel,
        count: counts[allCats[j].id] || 0
      });
    }
    return result;
  }

  function sortRowsWithIndices(cls, colKey, sortDir) {
    var rows = Array.isArray(cls.rows) ? cls.rows : [];
    var cols = getColumnsForClassification(cls);
    var activeCol = null;
    for (var c = 0; c < cols.length; c++) {
      if (cols[c].key === colKey) {
        activeCol = cols[c];
        break;
      }
    }
    var numericMode = isColumnNumeric(activeCol);
    var dirMul = sortDir === 'desc' ? -1 : 1;

    var wrapped = [];
    for (var i = 0; i < rows.length; i++) {
      wrapped.push({ row: rows[i], origIdx: i });
    }

    wrapped.sort(function (a, b) {
      var rankA = getCellValue(a.row, 'rank');
      var rankB = getCellValue(b.row, 'rank');
      var aRankNon = isNonRankedMarker(rankA);
      var bRankNon = isNonRankedMarker(rankB);

      var valA = getCellValue(a.row, colKey);
      var valB = getCellValue(b.row, colKey);
      var aValNon = isNonRankedMarker(valA);
      var bValNon = isNonRankedMarker(valB);

      // Keep NKL/DSQ and empty numeric values always at the end
      var aAtEnd = (numericMode && (aRankNon || aValNon)) || aValNon;
      var bAtEnd = (numericMode && (bRankNon || bValNon)) || bValNon;

      if (aAtEnd && !bAtEnd) return 1;
      if (!aAtEnd && bAtEnd) return -1;
      if (aAtEnd && bAtEnd) {
        var saEnd = String(valA || rankA || '');
        var sbEnd = String(valB || rankB || '');
        var cmpEnd = saEnd.localeCompare(sbEnd, 'pl', { sensitivity: 'base', numeric: true });
        return cmpEnd !== 0 ? cmpEnd : (a.origIdx - b.origIdx);
      }

      if (numericMode) {
        var na = parseNumericValue(valA);
        var nb = parseNumericValue(valB);
        if (na !== null && nb !== null) {
          if (na !== nb) return (na - nb) * dirMul;
          return a.origIdx - b.origIdx;
        }
        if (na !== null && nb === null) return -1;
        if (na === null && nb !== null) return 1;
      }

      var sa = String(valA);
      var sb = String(valB);
      var cmp = sa.localeCompare(sb, 'pl', { sensitivity: 'base', numeric: true });
      if (cmp !== 0) return cmp * dirMul;
      return a.origIdx - b.origIdx;
    });

    return wrapped;
  }

  function renderSubViewTables(data, comp, hState) {
    if (data.classifications.length === 0) {
      return (
        '<div class="card"><div class="card-body">' +
          '<div class="alert alert-warning">Brak sparsowanych tabel klasyfikacji w module <code>js/history-2026.js</code>. Sprawdź, czy plik danych został poprawnie załadowany.</div>' +
        '</div></div>'
      );
    }

    // Group counts
    var groupCounts = { all: data.classifications.length };
    for (var gi = 0; gi < data.classifications.length; gi++) {
      var gId = data.classifications[gi].group;
      groupCounts[gId] = (groupCounts[gId] || 0) + 1;
    }

    var groupPillsHtml =
      '<button type="button" class="filter-pill' + (hState.groupFilter === 'all' ? ' active' : '') + '" data-action="history-filter-group" data-group="all">' +
        'Wszystkie <span class="pill-count">' + groupCounts.all + '</span>' +
      '</button>';
    for (var g = 0; g < data.groups.length; g++) {
      var grp = data.groups[g];
      var cnt = groupCounts[grp.id] || 0;
      groupPillsHtml +=
        '<button type="button" class="filter-pill' + (hState.groupFilter === grp.id ? ' active' : '') + '" data-action="history-filter-group" data-group="' + escapeHtml(grp.id) + '" title="' + escapeHtml(grp.label) + '">' +
          escapeHtml(getGroupShortLabel(data, grp.id)) + ' <span class="pill-count">' + cnt + '</span>' +
        '</button>';
    }

    var catList = getAvailableCategories(data, hState.groupFilter);
    var catPillsHtml =
      '<button type="button" class="filter-pill filter-pill-sm' + (hState.categoryFilter === 'all' ? ' active' : '') + '" data-action="history-filter-category" data-category="all">Wszystkie</button>';
    for (var ci = 0; ci < catList.length; ci++) {
      var cat = catList[ci];
      var isSel = hState.categoryFilter === cat.id;
      catPillsHtml +=
        '<button type="button" class="filter-pill filter-pill-sm' + (isSel ? ' active' : '') + (cat.count === 0 && !isSel ? ' is-empty' : '') + '" data-action="history-filter-category" data-category="' + escapeHtml(cat.id) + '" title="' + escapeHtml(cat.fullLabel) + '">' +
          escapeHtml(cat.shortLabel) + (cat.count > 0 ? ' <span class="pill-count">' + cat.count + '</span>' : '') +
        '</button>';
    }

    var matching = getFilteredClassifications(data, hState);
    var activeCls = null;
    for (var mi = 0; mi < matching.length; mi++) {
      if (matching[mi].id === hState.selectedClassificationId) {
        activeCls = matching[mi];
        break;
      }
    }
    if (!activeCls && matching.length > 0) {
      activeCls = matching[0];
      hState.selectedClassificationId = activeCls.id;
    }

    // Classification dropdown options & quick chips
    var selectOptsHtml = '';
    var quickCardsHtml = '';
    for (var m = 0; m < matching.length; m++) {
      var item = matching[m];
      var rowCnt = Array.isArray(item.rows) ? item.rows.length : 0;
      var isAct = activeCls && activeCls.id === item.id;
      var grpShort = getGroupShortLabel(data, item.group);
      selectOptsHtml +=
        '<option value="' + escapeHtml(item.id) + '"' + (isAct ? ' selected' : '') + '>' +
          '[' + escapeHtml(grpShort) + '] ' + escapeHtml(item.title) + ' (' + rowCnt + ' poz.)' +
        '</option>';

      quickCardsHtml +=
        '<button type="button" class="history-cls-chip' + (isAct ? ' active' : '') + '" data-action="history-select-cls" data-cls-id="' + escapeHtml(item.id) + '">' +
          '<span class="history-cls-chip-top">' +
            '<span class="badge ' + getGroupBadgeClass(item.group) + '">' + escapeHtml(grpShort) + '</span>' +
            '<span class="mono text-muted" style="font-size:11px;">' + rowCnt + ' poz.</span>' +
          '</span>' +
          '<span class="history-cls-chip-title">' + escapeHtml(item.title) + '</span>' +
        '</button>';
    }

    var filterCardHtml =
      '<div class="card mb-16">' +
        '<div class="card-body history-filter-body">' +
          '<div class="history-filter-row">' +
            '<div class="history-filter-label">Grupa klasyfikacji</div>' +
            '<div class="filter-pills">' + groupPillsHtml + '</div>' +
          '</div>' +
          '<div class="history-filter-row">' +
            '<div class="history-filter-label">Kategoria</div>' +
            '<div class="filter-pills">' + catPillsHtml + '</div>' +
          '</div>' +
          '<div class="history-filter-row history-selector-row">' +
            '<div class="form-group" style="flex:1;min-width:260px;">' +
              '<label for="history-cls-select">Aktywna tabela klasyfikacji (' + matching.length + ' ' + (matching.length === 1 ? 'tabela' : 'tabel') + ')</label>' +
              '<select id="history-cls-select" class="form-control" data-action="history-select-cls-dropdown">' +
                (selectOptsHtml || '<option value="">— Brak tabel dla wybranych filtrów —</option>') +
              '</select>' +
            '</div>' +
          '</div>' +
          (matching.length > 1
            ? '<div class="history-cls-strip" aria-label="Szybki wybór tabeli">' + quickCardsHtml + '</div>'
            : '') +
        '</div>' +
      '</div>';

    if (!activeCls) {
      return (
        filterCardHtml +
        '<div class="card"><div class="card-body">' +
          '<div class="alert alert-info">Brak klasyfikacji spełniających wybrane kryteria grupy i kategorii. <button type="button" class="btn btn-outline btn-xs" style="margin-left:8px;" data-action="history-reset-filters">Pokaż wszystkie</button></div>' +
        '</div></div>'
      );
    }

    var cols = getColumnsForClassification(activeCls);
    // Validate sortKey exists in activeCls columns
    var validSortKey = false;
    for (var vk = 0; vk < cols.length; vk++) {
      if (cols[vk].key === hState.sortKey) {
        validSortKey = true;
        break;
      }
    }
    var sortKey = validSortKey ? hState.sortKey : cols[0].key;
    var sortDir = hState.sortDir === 'desc' ? 'desc' : 'asc';

    var sortedWrapped = sortRowsWithIndices(activeCls, sortKey, sortDir);
    var tableQ = (hState.tableSearch || '').trim();
    var filteredWrapped = [];

    for (var ri = 0; ri < sortedWrapped.length; ri++) {
      var w = sortedWrapped[ri];
      if (tableQ) {
        var hayParts = [];
        for (var c2 = 0; c2 < cols.length; c2++) {
          var cv = getCellValue(w.row, cols[c2].key);
          if (cv !== null) hayParts.push(String(cv));
        }
        if (!matchesTokenQuery(foldPolish(hayParts.join(' ')), tableQ)) continue;
      }
      filteredWrapped.push(w);
    }

    var thHtml = '';
    for (var hc = 0; hc < cols.length; hc++) {
      var col = cols[hc];
      var isSorted = col.key === sortKey;
      var arrow = isSorted ? (sortDir === 'asc' ? '▲' : '▼') : '⇅';
      var alignClass = isColumnNumeric(col) && col.key !== 'rank' ? ' num text-right' : (col.key === 'rank' ? ' text-center' : '');
      thHtml +=
        '<th class="sortable-th' + (isSorted ? ' is-sorted' : '') + alignClass + '" data-action="history-sort-col" data-col-key="' + escapeHtml(col.key) + '" title="Kliknij, aby posortować wg: ' + escapeHtml(col.label) + '">' +
          '<span class="th-sort-inner">' +
            '<span>' + escapeHtml(col.label) + '</span>' +
            '<span class="sort-indicator">' + arrow + '</span>' +
          '</span>' +
        '</th>';
    }
    thHtml += '<th class="text-right">Akcja</th>';

    var clsType = activeCls.type === 'team' ? 'team' : 'individual';
    var highlightKey = hState.highlightName ? (clsType === 'individual' ? canonicalPersonKey(hState.highlightName) : foldPolish(hState.highlightName)) : '';

    var tbodyHtml = '';
    if (filteredWrapped.length === 0) {
      tbodyHtml = '<tr><td colspan="' + (cols.length + 1) + '" class="text-center text-muted" style="padding:28px;">Brak wierszy pasujących do frazy „' + escapeHtml(tableQ) + '”.</td></tr>';
    } else {
      for (var fi = 0; fi < filteredWrapped.length; fi++) {
        var entry = filteredWrapped[fi];
        var row = entry.row;
        var rankRaw = getCellValue(row, 'rank');
        var rankNum = parseNumericValue(rankRaw);
        var rowName = String(getCellValue(row, 'name') || '').trim();
        var rowKey = clsType === 'individual' ? canonicalPersonKey(rowName) : foldPolish(rowName);
        var isHighlighted = highlightKey && rowKey === highlightKey;
        var alreadyInComp = isEntityInCompetition(comp, clsType, rowName);

        var trClasses = [];
        if (isHighlighted) trClasses.push('row-history-highlight');
        if (/^dsq$/i.test(String(rankRaw || '').trim())) trClasses.push('row-dsq');
        else if (isNonRankedMarker(rankRaw)) trClasses.push('row-nkl');
        else if (rankNum === 1) trClasses.push('row-medal-1');
        else if (rankNum === 2) trClasses.push('row-medal-2');
        else if (rankNum === 3) trClasses.push('row-medal-3');

        var tdsHtml = '';
        for (var bc = 0; bc < cols.length; bc++) {
          var bCol = cols[bc];
          var val = getCellValue(row, bCol.key);

          if (bCol.key === 'rank') {
            tdsHtml += '<td class="text-center">' + renderRankBadge(val) + '</td>';
          } else if (bCol.key === 'name') {
            tdsHtml +=
              '<td>' +
                (rowName
                  ? '<button type="button" class="history-name-link" data-action="history-open-profile" data-name="' + escapeHtml(rowName) + '" title="Otwórz globalny profil wszystkich wyników 2026">' + escapeHtml(rowName) + '</button>'
                  : '<span class="text-muted">—</span>') +
              '</td>';
          } else if (isColumnNumeric(bCol)) {
            tdsHtml += '<td class="num text-right' + (bCol.key === 'points' ? ' fw-700' : '') + '">' + escapeHtml(formatDisplayValue(val, bCol)) + '</td>';
          } else {
            tdsHtml += '<td>' + escapeHtml(formatDisplayValue(val, bCol)) + '</td>';
          }
        }

        var importBtnClass = alreadyInComp ? 'btn btn-success-soft btn-xs' : 'btn btn-outline btn-xs history-import-btn';
        var importBtnLabel = alreadyInComp ? '✓ W zawodach' : '+ Do zawodów';
        var importBtnTitle = alreadyInComp
          ? 'Już dodano do aktywnych zawodów (kliknij, aby zweryfikować)'
          : (clsType === 'team' ? 'Dodaj drużynę do aktywnych zawodów' : 'Dodaj zawodnika do aktywnych zawodów');

        tdsHtml +=
          '<td class="text-right">' +
            '<button type="button" class="' + importBtnClass + '" data-action="history-import-row" data-cls-id="' + escapeHtml(activeCls.id) + '" data-row-idx="' + entry.origIdx + '" title="' + escapeHtml(importBtnTitle) + '">' +
              importBtnLabel +
            '</button>' +
          '</td>';

        tbodyHtml += '<tr' + (trClasses.length ? ' class="' + trClasses.join(' ') + '"' : '') + '>' + tdsHtml + '</tr>';
      }
    }

    var pdfHref = safeExternalUrl(activeCls.pdfUrl);
    var totalInCls = Array.isArray(activeCls.rows) ? activeCls.rows.length : 0;

    return (
      filterCardHtml +
      '<div class="card">' +
        '<div class="card-header history-table-header">' +
          '<div>' +
            '<div class="history-badges-row">' +
              '<span class="badge ' + getGroupBadgeClass(activeCls.group) + '">' + escapeHtml(getGroupLabel(data, activeCls.group)) + '</span>' +
              '<span class="badge badge-slate">' + escapeHtml(activeCls.categoryLabel || getCategoryShortLabel(activeCls.category)) + '</span>' +
              '<span class="badge ' + (clsType === 'team' ? 'badge-teal' : 'badge-sky') + '">' + (clsType === 'team' ? 'Drużynowa' : 'Indywidualna') + '</span>' +
              '<span class="badge badge-slate mono">' + filteredWrapped.length + (tableQ ? ' / ' + totalInCls : '') + ' poz.</span>' +
            '</div>' +
            '<h2 class="card-title mt-12" style="margin-top:6px;">' + escapeHtml(activeCls.title) + '</h2>' +
            (activeCls.subtitle ? '<p class="card-subtitle">' + escapeHtml(activeCls.subtitle) + '</p>' : '') +
          '</div>' +
          '<div class="toolbar-group">' +
            '<div class="history-inline-search">' +
              '<input id="history-table-search-input" type="search" class="form-control form-control-sm" data-action="history-table-search" value="' + escapeHtml(hState.tableSearch || '') + '" placeholder="Filtruj w tej tabeli…">' +
              (tableQ ? '<button type="button" class="btn btn-outline btn-xs" data-action="history-clear-table-search" title="Wyczyść filtr">×</button>' : '') +
            '</div>' +
            (pdfHref
              ? '<a href="' + escapeHtml(pdfHref) + '" target="_blank" rel="noopener noreferrer" class="btn btn-navy btn-sm">Otwórz oryginalny PDF ↗</a>'
              : '') +
          '</div>' +
        '</div>' +
        (hState.highlightName
          ? '<div class="history-highlight-bar">' +
              '<span>Wyróżniono profil: <strong>' + escapeHtml(hState.highlightName) + '</strong></span>' +
              '<button type="button" class="btn btn-outline btn-xs" data-action="history-clear-highlight">Ukryj wyróżnienie</button>' +
            '</div>'
          : '') +
        '<div class="table-wrap">' +
          '<table class="data-table history-data-table">' +
            '<thead><tr>' + thHtml + '</tr></thead>' +
            '<tbody>' + tbodyHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-VIEW 2: Globalna wyszukiwarka zawodnika / drużyny / okręgu
     ======================================================================== */
  function renderProfileCard(data, comp, ent) {
    var alreadyInComp = isEntityInCompetition(comp, ent.type, ent.name);
    var primaryClub = ent.clubs.length > 0 ? ent.clubs[0] : '';

    var medalsHtml = '';
    if (ent.medals.gold > 0) medalsHtml += '<span class="medal-badge medal-1">🥇 ×' + ent.medals.gold + '</span>';
    if (ent.medals.silver > 0) medalsHtml += '<span class="medal-badge medal-2">🥈 ×' + ent.medals.silver + '</span>';
    if (ent.medals.bronze > 0) medalsHtml += '<span class="medal-badge medal-3">🥉 ×' + ent.medals.bronze + '</span>';

    var rowsHtml = '';
    for (var i = 0; i < ent.appearances.length; i++) {
      var app = ent.appearances[i];
      var pdfHref = safeExternalUrl(app.pdfUrl);
      var ptsText = app.points !== null && app.points !== undefined && app.points !== '' ? formatDisplayValue(app.points, { key: 'points' }) : '—';
      var wText = app.weight !== null && app.weight !== undefined && app.weight !== '' ? formatDisplayValue(app.weight, { key: 'weight' }) : '—';

      rowsHtml +=
        '<tr>' +
          '<td class="text-center" style="width:72px;">' + renderRankBadge(app.rank) + '</td>' +
          '<td>' +
            '<div class="history-app-title">' + escapeHtml(app.clsTitle) + '</div>' +
            '<div class="history-app-meta">' +
              '<span class="badge ' + getGroupBadgeClass(app.group) + '">' + escapeHtml(getGroupShortLabel(data, app.group)) + '</span> ' +
              '<span class="badge badge-slate">' + escapeHtml(app.categoryLabel) + '</span>' +
              (app.club ? ' <span class="text-muted">• ' + escapeHtml(app.club) + '</span>' : '') +
            '</div>' +
          '</td>' +
          '<td class="num text-right fw-600">' + escapeHtml(ptsText) + '</td>' +
          '<td class="num text-right">' + escapeHtml(wText) + '</td>' +
          '<td class="text-right">' +
            '<div class="btn-group">' +
              '<button type="button" class="btn btn-outline btn-xs" data-action="history-jump-table" data-cls-id="' + escapeHtml(app.clsId) + '" data-highlight-name="' + escapeHtml(app.name) + '">Tabela</button>' +
              (pdfHref
                ? '<a href="' + escapeHtml(pdfHref) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">PDF ↗</a>'
                : '') +
            '</div>' +
          '</td>' +
        '</tr>';
    }

    return (
      '<div class="card history-profile-card">' +
        '<div class="card-header">' +
          '<div>' +
            '<div class="history-profile-head-row">' +
              '<h3 class="card-title">' + escapeHtml(ent.name) + '</h3>' +
              '<span class="badge ' + (ent.type === 'team' ? 'badge-teal' : 'badge-sky') + '">' + (ent.type === 'team' ? 'Drużyna' : 'Zawodnik') + '</span>' +
              '<span class="badge badge-slate">' + ent.appearances.length + ' ' + (ent.appearances.length === 1 ? 'klasyfikacja' : (ent.appearances.length < 5 ? 'klasyfikacje' : 'klasyfikacji')) + '</span>' +
              medalsHtml +
            '</div>' +
            (ent.clubs.length > 0
              ? '<p class="card-subtitle">Okręg / Klub: ' + escapeHtml(ent.clubs.join(' • ')) + '</p>'
              : '') +
          '</div>' +
          '<div>' +
            '<button type="button" class="btn ' + (alreadyInComp ? 'btn-success-soft' : 'btn-teal') + ' btn-sm" data-action="history-import-profile" data-entity-type="' + escapeHtml(ent.type) + '" data-entity-name="' + escapeHtml(ent.name) + '" data-entity-club="' + escapeHtml(primaryClub) + '">' +
              (alreadyInComp ? '✓ W bieżących zawodach' : '+ Dodaj do bieżących zawodów') +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="data-table">' +
            '<thead><tr><th class="text-center">M-ce</th><th>Klasyfikacja</th><th class="text-right">Punkty</th><th class="text-right">Waga</th><th class="text-right">Podgląd</th></tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>'
    );
  }

  function renderSubViewSearch(data, index, comp, hState) {
    var q = (hState.globalSearch || '').trim();
    var typeFilter = hState.globalTypeFilter || 'all';
    var groupFilter = hState.globalGroupFilter || 'all';

    var groupOpts = '<option value="all">Wszystkie grupy</option>';
    for (var g = 0; g < data.groups.length; g++) {
      var grp = data.groups[g];
      groupOpts += '<option value="' + escapeHtml(grp.id) + '"' + (groupFilter === grp.id ? ' selected' : '') + '>' + escapeHtml(grp.label) + '</option>';
    }

    var searchCardHtml =
      '<div class="card mb-16">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">Globalna wyszukiwarka zawodnika, drużyny i okręgu</h2>' +
            '<p class="card-subtitle">Przeszukuje wszystkie ' + data.classifications.length + ' klasyfikacji jednocześnie — działa również bez polskich znaków (np. „Slask”, „Lodz”, „Blazej”).</p>' +
          '</div>' +
        '</div>' +
        '<div class="card-body">' +
          '<div class="history-global-search-bar">' +
            '<input id="history-global-search-input" type="search" class="form-control" data-action="history-global-search" value="' + escapeHtml(hState.globalSearch || '') + '" placeholder="Wpisz nazwisko, imię, drużynę lub okręg PZW…">' +
            (q ? '<button type="button" class="btn btn-outline" data-action="history-clear-global-search">Wyczyść</button>' : '') +
          '</div>' +
          '<div class="toolbar mt-12 mb-0">' +
            '<div class="filter-pills">' +
              '<button type="button" class="filter-pill filter-pill-sm' + (typeFilter === 'all' ? ' active' : '') + '" data-action="history-global-type" data-type="all">Wszyscy</button>' +
              '<button type="button" class="filter-pill filter-pill-sm' + (typeFilter === 'individual' ? ' active' : '') + '" data-action="history-global-type" data-type="individual">Zawodnicy indywidualni</button>' +
              '<button type="button" class="filter-pill filter-pill-sm' + (typeFilter === 'team' ? ' active' : '') + '" data-action="history-global-type" data-type="team">Drużyny</button>' +
            '</div>' +
            '<div class="toolbar-group">' +
              '<label for="history-global-group-select" class="text-muted" style="font-size:12px;font-weight:600;">Grupa:</label>' +
              '<select id="history-global-group-select" class="form-control form-control-sm" style="width:auto;" data-action="history-global-group">' + groupOpts + '</select>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (index.entities.length === 0) {
      return searchCardHtml + '<div class="alert alert-warning">Brak zindeksowanych danych do przeszukania.</div>';
    }

    // Filter entities
    var matches = [];
    for (var i = 0; i < index.entities.length; i++) {
      var ent = index.entities[i];
      if (typeFilter !== 'all' && ent.type !== typeFilter) continue;
      if (groupFilter !== 'all') {
        var hasGrp = false;
        for (var a = 0; a < ent.appearances.length; a++) {
          if (ent.appearances[a].group === groupFilter) {
            hasGrp = true;
            break;
          }
        }
        if (!hasGrp) continue;
      }
      if (q && !matchesTokenQuery(ent.searchHaystack, q)) continue;

      if (groupFilter !== 'all') {
        // Clone shallow with filtered appearances for focused view
        var filteredApps = ent.appearances.filter(function (ap) { return ap.group === groupFilter; });
        matches.push({
          key: ent.key,
          type: ent.type,
          name: ent.name,
          clubs: ent.clubs,
          appearances: filteredApps,
          medals: ent.medals,
          bestRank: ent.bestRank
        });
      } else {
        matches.push(ent);
      }
    }

    // If no query entered, show quick spotlight of top multi-classification profiles + clickable chips
    if (!q && typeFilter === 'all' && groupFilter === 'all') {
      var topProfiles = matches.slice(0, 10);
      var suggestionChips = '';
      for (var s = 0; s < Math.min(12, matches.length); s++) {
        suggestionChips +=
          '<button type="button" class="filter-pill filter-pill-sm" data-action="history-open-profile" data-name="' + escapeHtml(matches[s].name) + '">' +
            escapeHtml(matches[s].name) + ' <span class="pill-count">' + matches[s].appearances.length + '</span>' +
          '</button>';
      }

      var topHtml = '';
      for (var tp = 0; tp < topProfiles.length; tp++) {
        topHtml += renderProfileCard(data, comp, topProfiles[tp]);
      }

      return (
        searchCardHtml +
        '<div class="card mb-16">' +
          '<div class="card-body">' +
            '<div class="history-filter-label mb-12">Najczęściej klasyfikowani w sezonie 2026 (kliknij, aby zawęzić):</div>' +
            '<div class="filter-pills">' + suggestionChips + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="history-results-meta mb-12">Przykładowe profile z największą liczbą klasyfikacji w sezonie 2026 (wpisz frazę powyżej, aby przeszukać wszystkie <strong>' + index.entities.length.toLocaleString('pl-PL') + '</strong> profili):</div>' +
        '<div class="history-profiles-list">' + topHtml + '</div>'
      );
    }

    if (matches.length === 0) {
      return (
        searchCardHtml +
        '<div class="card"><div class="card-body">' +
          '<div class="alert alert-info">Nie znaleziono zawodników, drużyn ani okręgów pasujących do frazy „<strong>' + escapeHtml(q) + '</strong>”. Spróbuj wpisać samo nazwisko lub nazwę okręgu (np. „Mazowiecki”, „Śląsk”).</div>' +
        '</div></div>'
      );
    }

    var MAX_RENDER = 50;
    var slice = matches.slice(0, MAX_RENDER);
    var cardsHtml = '';
    for (var m = 0; m < slice.length; m++) {
      cardsHtml += renderProfileCard(data, comp, slice[m]);
    }

    return (
      searchCardHtml +
      '<div class="history-results-meta mb-12">' +
        'Znaleziono <strong>' + matches.length.toLocaleString('pl-PL') + '</strong> ' +
        (matches.length === 1 ? 'profil' : (matches.length < 5 ? 'profile' : 'profili')) +
        (q ? ' dla frazy „<strong>' + escapeHtml(q) + '</strong>”' : '') +
        (matches.length > MAX_RENDER ? ' (wyświetlono pierwsze ' + MAX_RENDER + ' — doprecyzuj zapytanie, aby zawęzić listę).' : '.') +
      '</div>' +
      '<div class="history-profiles-list">' + cardsHtml + '</div>'
    );
  }

  /* ========================================================================
     SUB-VIEW 3: Katalog wszystkich 42 oryginalnych dokumentów PDF
     ======================================================================== */
  function renderSubViewCatalog(data, hState) {
    var catalog = data.pdfCatalog;
    var q = (hState.catalogSearch || '').trim();
    var mode = hState.catalogMode || 'all';

    var parsedCount = 0;
    for (var c = 0; c < catalog.length; c++) {
      if (catalog[c].classificationId && findClassificationById(data, catalog[c].classificationId)) {
        parsedCount++;
      }
    }
    var pdfOnlyCount = catalog.length - parsedCount;

    var toolbarHtml =
      '<div class="card mb-16">' +
        '<div class="card-header">' +
          '<div>' +
            '<h2 class="card-title">Katalog wszystkich oficjalnych dokumentów PDF (' + catalog.length + ')</h2>' +
            '<p class="card-subtitle">Pełne zestawienie dokumentów ze strony GKS PZW — dyscyplina spławikowa 2026.</p>' +
          '</div>' +
          '<div class="toolbar-group">' +
            '<input id="history-catalog-search-input" type="search" class="form-control form-control-sm" style="min-width:240px;" data-action="history-catalog-search" value="' + escapeHtml(hState.catalogSearch || '') + '" placeholder="Szukaj PDF po tytule, sekcji, uwadze…">' +
            (q ? '<button type="button" class="btn btn-outline btn-xs" data-action="history-clear-catalog-search">Wyczyść</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="card-body" style="padding:12px 18px;">' +
          '<div class="filter-pills">' +
            '<button type="button" class="filter-pill filter-pill-sm' + (mode === 'all' ? ' active' : '') + '" data-action="history-catalog-mode" data-mode="all">Wszystkie <span class="pill-count">' + catalog.length + '</span></button>' +
            '<button type="button" class="filter-pill filter-pill-sm' + (mode === 'parsed' ? ' active' : '') + '" data-action="history-catalog-mode" data-mode="parsed">Z tabelą w aplikacji <span class="pill-count">' + parsedCount + '</span></button>' +
            '<button type="button" class="filter-pill filter-pill-sm' + (mode === 'pdf-only' ? ' active' : '') + '" data-action="history-catalog-mode" data-mode="pdf-only">Tylko oryginalny PDF <span class="pill-count">' + pdfOnlyCount + '</span></button>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (catalog.length === 0) {
      return toolbarHtml + '<div class="alert alert-warning">Katalog PDF jest pusty.</div>';
    }

    // Group items by section preserving official order
    var sectionsOrder = [];
    var sectionsMap = {};
    var shownTotal = 0;

    for (var i = 0; i < catalog.length; i++) {
      var item = catalog[i];
      var hasTable = !!(item.classificationId && findClassificationById(data, item.classificationId));
      if (mode === 'parsed' && !hasTable) continue;
      if (mode === 'pdf-only' && hasTable) continue;

      if (q) {
        var hay = foldPolish((item.section || '') + ' ' + (item.title || '') + ' ' + (item.note || ''));
        if (!matchesTokenQuery(hay, q)) continue;
      }

      var secName = item.section || 'Pozostałe dokumenty';
      if (!sectionsMap[secName]) {
        sectionsMap[secName] = [];
        sectionsOrder.push(secName);
      }
      sectionsMap[secName].push({ item: item, hasTable: hasTable });
      shownTotal++;
    }

    if (shownTotal === 0) {
      return (
        toolbarHtml +
        '<div class="card"><div class="card-body">' +
          '<div class="alert alert-info">Brak dokumentów PDF spełniających kryteria filtrowania.</div>' +
        '</div></div>'
      );
    }

    var sectionsHtml = '';
    for (var s = 0; s < sectionsOrder.length; s++) {
      var sTitle = sectionsOrder[s];
      var items = sectionsMap[sTitle];
      var cardsHtml = '';

      for (var k = 0; k < items.length; k++) {
        var doc = items[k].item;
        var hasTbl = items[k].hasTable;
        var href = safeExternalUrl(doc.url);

        cardsHtml +=
          '<div class="pdf-catalog-card' + (hasTbl ? ' has-table' : '') + '">' +
            '<div class="pdf-catalog-card-top">' +
              '<span class="badge ' + (hasTbl ? 'badge-teal' : 'badge-slate') + '">' + (hasTbl ? 'Tabela w aplikacji' : 'PDF źródłowy') + '</span>' +
              (doc.note ? '<span class="badge badge-gold" title="' + escapeHtml(doc.note) + '">' + escapeHtml(doc.note) + '</span>' : '') +
            '</div>' +
            '<div class="pdf-catalog-title">' + escapeHtml(doc.title) + '</div>' +
            '<div class="pdf-catalog-actions">' +
              (hasTbl
                ? '<button type="button" class="btn btn-primary btn-xs" data-action="history-jump-table" data-cls-id="' + escapeHtml(doc.classificationId) + '">Zobacz tabelę</button>'
                : '') +
              (href
                ? '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">Otwórz PDF ↗</a>'
                : '') +
            '</div>' +
          '</div>';
      }

      sectionsHtml +=
        '<div class="card">' +
          '<div class="card-header">' +
            '<h3 class="card-title">' + escapeHtml(sTitle) + ' <span class="badge badge-sky">' + items.length + '</span></h3>' +
          '</div>' +
          '<div class="card-body">' +
            '<div class="pdf-catalog-grid">' + cardsHtml + '</div>' +
          '</div>' +
        '</div>';
    }

    return toolbarHtml + sectionsHtml;
  }

  /* ========================================================================
     Main Tab Render Entry Point
     ======================================================================== */
  function renderTab(state, comp, uiState) {
    var data = getHistoryData();
    var hState = ensureHistoryState(uiState);
    var index = getGlobalIndex(data);

    var headerHtml = renderHeaderAndKpi(data, index, hState, comp);

    if (!data.available) {
      return (
        headerHtml +
        '<div class="card"><div class="card-body">' +
          '<div class="alert alert-warning"><div><strong>Brak danych historycznych:</strong> plik <code>js/history-2026.js</code> nie został jeszcze załadowany lub jest pusty. Sprawdź poprawność plików aplikacji.</div></div>' +
        '</div></div>'
      );
    }

    var bodyHtml = '';
    if (hState.subview === 'search') {
      bodyHtml = renderSubViewSearch(data, index, comp, hState);
    } else if (hState.subview === 'catalog') {
      bodyHtml = renderSubViewCatalog(data, hState);
    } else {
      bodyHtml = renderSubViewTables(data, comp, hState);
    }

    return '<div class="history-module">' + headerHtml + bodyHtml + '</div>';
  }

  /* ========================================================================
     Event Delegation Handlers (called from js/app.js)
     ======================================================================== */
  function handleClick(action, target, ctx) {
    var data = getHistoryData();
    var hState = ensureHistoryState(ctx.uiState);

    if (action === 'history-switch-subview') {
      hState.subview = target.getAttribute('data-subview') || 'tables';
      ctx.render();
      return true;
    }

    if (action === 'history-filter-group') {
      var nextGrp = target.getAttribute('data-group') || 'all';
      hState.groupFilter = nextGrp;
      hState.tableSearch = '';
      hState.highlightName = '';
      // If current group + category yields 0 results, reset category to 'all'
      if (hState.categoryFilter !== 'all' && getFilteredClassifications(data, hState).length === 0) {
        hState.categoryFilter = 'all';
      }
      var listAfterGrp = getFilteredClassifications(data, hState);
      if (listAfterGrp.length > 0) {
        hState.selectedClassificationId = listAfterGrp[0].id;
        hState.sortKey = getColumnsForClassification(listAfterGrp[0])[0].key;
        hState.sortDir = 'asc';
      }
      ctx.render();
      return true;
    }

    if (action === 'history-filter-category') {
      hState.categoryFilter = target.getAttribute('data-category') || 'all';
      hState.tableSearch = '';
      hState.highlightName = '';
      var listAfterCat = getFilteredClassifications(data, hState);
      if (listAfterCat.length > 0) {
        hState.selectedClassificationId = listAfterCat[0].id;
        hState.sortKey = getColumnsForClassification(listAfterCat[0])[0].key;
        hState.sortDir = 'asc';
      }
      ctx.render();
      return true;
    }

    if (action === 'history-reset-filters') {
      hState.groupFilter = 'all';
      hState.categoryFilter = 'all';
      hState.tableSearch = '';
      hState.highlightName = '';
      if (data.classifications.length > 0) {
        hState.selectedClassificationId = data.classifications[0].id;
        hState.sortKey = getColumnsForClassification(data.classifications[0])[0].key;
        hState.sortDir = 'asc';
      }
      ctx.render();
      return true;
    }

    if (action === 'history-select-cls') {
      var clsId = target.getAttribute('data-cls-id');
      var found = findClassificationById(data, clsId);
      if (found) {
        hState.selectedClassificationId = found.id;
        hState.tableSearch = '';
        hState.highlightName = '';
        hState.sortKey = getColumnsForClassification(found)[0].key;
        hState.sortDir = 'asc';
        ctx.render();
      }
      return true;
    }

    if (action === 'history-sort-col') {
      var colKey = target.getAttribute('data-col-key');
      if (!colKey) return true;
      if (hState.sortKey === colKey) {
        hState.sortDir = hState.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        hState.sortKey = colKey;
        hState.sortDir = 'asc';
      }
      ctx.render();
      return true;
    }

    if (action === 'history-clear-table-search') {
      hState.tableSearch = '';
      ctx.render();
      return true;
    }

    if (action === 'history-clear-highlight') {
      hState.highlightName = '';
      ctx.render();
      return true;
    }

    if (action === 'history-open-profile') {
      var nameQ = target.getAttribute('data-name') || '';
      hState.subview = 'search';
      hState.globalSearch = nameQ;
      hState.globalTypeFilter = 'all';
      hState.globalGroupFilter = 'all';
      ctx.render();
      if (global.scrollTo) {
        try { global.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      }
      return true;
    }

    if (action === 'history-clear-global-search') {
      hState.globalSearch = '';
      ctx.render();
      var gInp = document.getElementById('history-global-search-input');
      if (gInp) gInp.focus();
      return true;
    }

    if (action === 'history-global-type') {
      hState.globalTypeFilter = target.getAttribute('data-type') || 'all';
      ctx.render();
      return true;
    }

    if (action === 'history-jump-table') {
      var jumpId = target.getAttribute('data-cls-id');
      var hlName = target.getAttribute('data-highlight-name') || '';
      var jumpCls = findClassificationById(data, jumpId);
      if (jumpCls) {
        hState.subview = 'tables';
        hState.groupFilter = 'all';
        hState.categoryFilter = 'all';
        hState.selectedClassificationId = jumpCls.id;
        hState.tableSearch = '';
        hState.highlightName = hlName;
        hState.sortKey = getColumnsForClassification(jumpCls)[0].key;
        hState.sortDir = 'asc';
        ctx.render();
        if (global.scrollTo) {
          try { global.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
        }
      }
      return true;
    }

    if (action === 'history-catalog-mode') {
      hState.catalogMode = target.getAttribute('data-mode') || 'all';
      ctx.render();
      return true;
    }

    if (action === 'history-clear-catalog-search') {
      hState.catalogSearch = '';
      ctx.render();
      return true;
    }

    if (action === 'history-import-row') {
      var impClsId = target.getAttribute('data-cls-id');
      var rowIdx = parseInt(target.getAttribute('data-row-idx'), 10);
      var impCls = findClassificationById(data, impClsId);
      if (!impCls || !Array.isArray(impCls.rows) || isNaN(rowIdx) || !impCls.rows[rowIdx]) {
        ctx.showToast('Nie odnaleziono wybranego wiersza do importu.', 'error');
        return true;
      }
      var rowObj = impCls.rows[rowIdx];
      var rType = impCls.type === 'team' ? 'team' : 'individual';
      var rName = getCellValue(rowObj, 'name') || '';
      var rClub = getCellValue(rowObj, 'club') || '';
      importEntityToCompetition(ctx, rType, rName, rClub);
      return true;
    }

    if (action === 'history-import-profile') {
      var eType = target.getAttribute('data-entity-type') === 'team' ? 'team' : 'individual';
      var eName = target.getAttribute('data-entity-name') || '';
      var eClub = target.getAttribute('data-entity-club') || '';
      importEntityToCompetition(ctx, eType, eName, eClub);
      return true;
    }

    return false;
  }

  function handleChange(action, target, ctx) {
    var data = getHistoryData();
    var hState = ensureHistoryState(ctx.uiState);

    if (action === 'history-select-cls-dropdown') {
      var clsId = target.value;
      var found = findClassificationById(data, clsId);
      if (found) {
        hState.selectedClassificationId = found.id;
        hState.tableSearch = '';
        hState.highlightName = '';
        hState.sortKey = getColumnsForClassification(found)[0].key;
        hState.sortDir = 'asc';
        ctx.render();
      }
      return true;
    }

    if (action === 'history-global-group') {
      hState.globalGroupFilter = target.value || 'all';
      ctx.render();
      return true;
    }

    return false;
  }

  function restoreInputFocus(inputId, caret) {
    var el = document.getElementById(inputId);
    if (el) {
      el.focus();
      try {
        if (typeof caret === 'number') {
          el.setSelectionRange(caret, caret);
        }
      } catch (err) {}
    }
  }

  function handleInput(action, target, ctx) {
    var hState = ensureHistoryState(ctx.uiState);
    var caret = target.selectionStart;

    if (action === 'history-table-search') {
      hState.tableSearch = target.value;
      ctx.render();
      restoreInputFocus('history-table-search-input', caret);
      return true;
    }

    if (action === 'history-global-search') {
      hState.globalSearch = target.value;
      ctx.render();
      restoreInputFocus('history-global-search-input', caret);
      return true;
    }

    if (action === 'history-catalog-search') {
      hState.catalogSearch = target.value;
      ctx.render();
      restoreInputFocus('history-catalog-search-input', caret);
      return true;
    }

    return false;
  }

  ZOSW.HistoryUI = {
    getDefaultState: getDefaultHistoryState,
    foldPolish: foldPolish,
    splitPolishName: splitPolishName,
    renderTab: renderTab,
    handleClick: handleClick,
    handleChange: handleChange,
    handleInput: handleInput
  };
})(window);
