(function (global) {
  'use strict';

  var ZOSW = (global.ZOSW = global.ZOSW || {});

  function escapeHtml(val) {
    if (val === null || val === undefined) {
      return '';
    }
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(num) {
    if (num === null || num === undefined || isNaN(Number(num))) {
      return '—';
    }
    var n = Number(num);
    if (Math.abs(n - Math.round(n)) < 1e-6) {
      return String(Math.round(n));
    }
    return n.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
  }

  function formatWeight(grams) {
    if (grams === null || grams === undefined || isNaN(Number(grams))) {
      return '—';
    }
    return Math.round(Number(grams)).toLocaleString('pl-PL');
  }

  function formatDateRange(comp) {
    if (!comp) return '';
    if (comp.date && comp.endDate && comp.endDate !== comp.date) {
      return comp.date + ' – ' + comp.endDate;
    }
    return comp.date || '';
  }

  function getCategoryInfo(categoryKey) {
    var cats = ZOSW.Store && ZOSW.Store.CATEGORIES ? ZOSW.Store.CATEGORIES : {};
    return (
      cats[categoryKey] || {
        name: categoryKey || 'Seniorzy',
        label: categoryKey || 'Seniorzy',
        maxRodMeters: 13,
        maxGroundbaitLiters: 20,
        roundDurationHours: 4
      }
    );
  }

  function buildMaps(competition) {
    var participantsById = {};
    var teamsById = {};
    var teams = (competition && competition.teams) || [];
    var participants = (competition && competition.participants) || [];

    for (var i = 0; i < teams.length; i++) {
      teamsById[teams[i].id] = teams[i];
    }
    for (var j = 0; j < participants.length; j++) {
      participantsById[participants[j].id] = participants[j];
    }
    return { participantsById: participantsById, teamsById: teamsById };
  }

  function getLayoutSafe(competition) {
    if (ZOSW.Draw && typeof ZOSW.Draw.buildPegLayout === 'function') {
      return ZOSW.Draw.buildPegLayout(competition);
    }
    // Minimal fallback if Draw is not loaded yet
    var sectors = (competition && competition.sectors) || [];
    var outSectors = [];
    var pegs = [];
    var cursor = 1;
    var totalPegs = sectors.reduce(function (s, sec) {
      return s + (Number(sec.pegsCount) || 0);
    }, 0);
    var extraSet = {};
    var extras = (competition && competition.extraPrivilegedPegs) || [];
    for (var e = 0; e < extras.length; e++) {
      extraSet[extras[e]] = true;
    }
    var privilegedPegs = [];

    for (var i = 0; i < sectors.length; i++) {
      var sec = sectors[i];
      var count = Number(sec.pegsCount) || 0;
      var startPeg = cursor;
      var endPeg = cursor + count - 1;
      outSectors.push({
        letter: sec.letter,
        pegsCount: count,
        startPeg: startPeg,
        endPeg: endPeg,
        neutralZoneAfter: Boolean(sec.neutralZoneAfter),
        subsectors: []
      });
      for (var p = startPeg; p <= endPeg; p++) {
        var isPriv =
          p === 1 ||
          p === totalPegs ||
          (p === endPeg && sec.neutralZoneAfter) ||
          (p === startPeg && i > 0 && sectors[i - 1].neutralZoneAfter) ||
          Boolean(extraSet[p]);
        if (isPriv) privilegedPegs.push(p);
        pegs.push({
          peg: p,
          sector: sec.letter,
          subsector: null,
          isBalancing: false,
          isPrivileged: isPriv,
          privilegedReason: isPriv ? 'Stanowisko uprzywilejowane (ZOSW IX.6)' : ''
        });
      }
      cursor = endPeg + 1;
    }

    return {
      sectors: outSectors,
      pegs: pegs,
      totalPegs: totalPegs,
      privilegedPegs: privilegedPegs
    };
  }

  function buildPegLookup(layout) {
    var map = {};
    if (layout && Array.isArray(layout.pegs)) {
      for (var i = 0; i < layout.pegs.length; i++) {
        map[layout.pegs[i].peg] = layout.pegs[i];
      }
    }
    return map;
  }

  function fullName(p) {
    if (!p) return '—';
    return ((p.lastName || '') + ' ' + (p.firstName || '')).trim() || '—';
  }

  function teamLabel(p, teamsById) {
    if (p && p.teamId && teamsById[p.teamId]) {
      return teamsById[p.teamId].name;
    }
    return 'Indywidualny';
  }

  function renderHeaderBlock(competition, docTitle, docSubtitle) {
    var cat = getCategoryInfo(competition.category);
    var dateStr = formatDateRange(competition);
    return (
      '<header class="print-doc-header">' +
      '  <div class="print-doc-header-top">' +
      '    <div class="print-org">' +
      '      <div class="print-org-main">POLSKI ZWIĄZEK WĘDKARSKI</div>' +
      (competition.district ? '      <div>Okręg: <strong>' + escapeHtml(competition.district) + '</strong></div>' : '') +
      (competition.organizer ? '      <div>Organizator: ' + escapeHtml(competition.organizer) + '</div>' : '') +
      '    </div>' +
      '    <div class="print-meta-right">' +
      '      <div><strong>' + escapeHtml(competition.name) + '</strong></div>' +
      '      <div>Łowisko: ' + escapeHtml(competition.location || '—') + '</div>' +
      '      <div>Termin: ' + escapeHtml(dateStr || '—') + '</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="print-doc-title-bar">' +
      '    <h1>' + escapeHtml(docTitle) + '</h1>' +
      (docSubtitle ? '    <div class="print-doc-subtitle">' + escapeHtml(docSubtitle) + '</div>' : '') +
      '  </div>' +
      '  <div class="print-doc-chips">' +
      '    <span>Kategoria: <strong>' + escapeHtml(cat.name) + '</strong></span>' +
      '    <span>Wędzisko maks.: <strong>' + escapeHtml(cat.maxRodMeters) + ' m</strong></span>' +
      '    <span>Zanęta maks.: <strong>' + escapeHtml(cat.maxGroundbaitLiters) + ' L</strong></span>' +
      '    <span>Czas tury: <strong>' + escapeHtml(cat.roundDurationHours) + ' h</strong></span>' +
      '    <span>Podstawa: <strong>ZOSW cz. 3 (12.09.2026)</strong></span>' +
      '  </div>' +
      '</header>'
    );
  }

  function renderSignaturesBlock(leftLabel, rightLabel, extraNote) {
    return (
      '<footer class="print-signatures">' +
      (extraNote ? '  <div class="print-signatures-note">' + escapeHtml(extraNote) + '</div>' : '') +
      '  <div class="print-sig-row">' +
      '    <div class="print-sig-box">' +
      '      <div class="print-sig-line"></div>' +
      '      <div class="print-sig-caption">' + escapeHtml(leftLabel || 'Sędzia Sekretarz') + '</div>' +
      '    </div>' +
      '    <div class="print-sig-box">' +
      '      <div class="print-sig-line"></div>' +
      '      <div class="print-sig-caption">' + escapeHtml(rightLabel || 'Sędzia Główny') + '</div>' +
      '    </div>' +
      '  </div>' +
      '</footer>'
    );
  }

  /**
   * 1. Lista losowania tury (pogrupowana wg sektorów)
   */
  function renderDrawSheet(competition, round) {
    if (!competition) {
      return '<div class="print-empty">Brak aktywnych zawodów do wydruku.</div>';
    }
    var roundKey = String(round || 1);
    var draw = competition.draws && competition.draws[roundKey];
    if (!draw) {
      return (
        '<div class="print-document">' +
        renderHeaderBlock(competition, 'LISTA LOSOWANIA — TURA ' + roundKey, 'Brak danych losowania') +
        '<div class="print-empty">Dla Tury ' + escapeHtml(roundKey) + ' nie przeprowadzono jeszcze losowania.</div>' +
        '</div>'
      );
    }

    var maps = buildMaps(competition);
    var layout = getLayoutSafe(competition);
    var pegLookup = buildPegLookup(layout);
    var sectorAssignments = draw.sectorAssignments || {};
    var pegAssignments = draw.pegAssignments || {};
    var isComplete = draw.stage === 'complete' || Object.keys(pegAssignments).length > 0;

    // Group participants by sector
    var bySector = {};
    for (var s = 0; s < layout.sectors.length; s++) {
      bySector[layout.sectors[s].letter] = [];
    }

    var participantIds = Object.keys(sectorAssignments);
    for (var i = 0; i < participantIds.length; i++) {
      var pid = participantIds[i];
      var secLetter = sectorAssignments[pid];
      if (!bySector[secLetter]) {
        bySector[secLetter] = [];
      }
      var pegNo = pegAssignments[pid] !== undefined ? Number(pegAssignments[pid]) : null;
      bySector[secLetter].push({
        pid: pid,
        participant: maps.participantsById[pid],
        peg: pegNo,
        pegInfo: pegNo !== null ? pegLookup[pegNo] || null : null
      });
    }

    // Build sector sections
    var sectorsHtml = '';
    for (var si = 0; si < layout.sectors.length; si++) {
      var sec = layout.sectors[si];
      var list = bySector[sec.letter] || [];
      list.sort(function (a, b) {
        if (a.peg !== null && b.peg !== null) {
          return a.peg - b.peg;
        }
        return fullName(a.participant).localeCompare(fullName(b.participant), 'pl');
      });

      var privCount = 0;
      var rowsHtml = '';
      for (var r = 0; r < list.length; r++) {
        var item = list[r];
        var p = item.participant;
        var isPriv = item.pegInfo && item.pegInfo.isPrivileged;
        if (isPriv) privCount++;
        var pegDisplay =
          item.peg !== null
            ? '<strong>' + escapeHtml(item.peg) + '</strong>' + (isPriv ? ' <span class="print-star" title="Stanowisko uprzywilejowane">★</span>' : '')
            : '—';
        var subDisplay = item.pegInfo && item.pegInfo.subsector ? escapeHtml(item.pegInfo.subsector) : '—';
        if (item.pegInfo && item.pegInfo.isBalancing) {
          subDisplay += ' <span class="print-tag">(wyr.)</span>';
        }

        rowsHtml +=
          '<tr' + (isPriv ? ' class="print-row-priv"' : '') + '>' +
          '  <td class="col-center col-num">' + pegDisplay + '</td>' +
          (competition.useSubsectors ? '  <td class="col-center">' + subDisplay + '</td>' : '') +
          '  <td><strong>' + escapeHtml(fullName(p)) + '</strong>' + (p && p.isReserve ? ' <span class="print-tag">[REZ]</span>' : '') + '</td>' +
          '  <td>' + escapeHtml(teamLabel(p, maps.teamsById)) + '</td>' +
          '  <td>' + escapeHtml((p && p.club) || '—') + '</td>' +
          '  <td class="col-center">' + escapeHtml((p && p.cardNumber) || '—') + '</td>' +
          '  <td class="col-sig"></td>' +
          '</tr>';
      }

      if (list.length === 0) {
        rowsHtml =
          '<tr><td colspan="' +
          (competition.useSubsectors ? 7 : 6) +
          '" class="col-center">Brak zawodników przypisanych do sektora.</td></tr>';
      }

      sectorsHtml +=
        '<section class="print-sector-block">' +
        '  <div class="print-sector-heading">' +
        '    <span>SEKTOR ' + escapeHtml(sec.letter) + ' (stanowiska ' + escapeHtml(sec.startPeg) + '–' + escapeHtml(sec.endPeg) + ')</span>' +
        '    <span class="print-sector-meta">Zawodników: ' +
        list.length +
        ' / ' +
        sec.pegsCount +
        (privCount > 0 ? ' • Uprzywilejowane (★): ' + privCount : '') +
        (sec.neutralZoneAfter ? ' • Strefa neutralna po sektorze' : '') +
        '</span>' +
        '  </div>' +
        '  <table class="print-table">' +
        '    <thead>' +
        '      <tr>' +
        '        <th class="col-center" style="width: 11%">Nr stan.</th>' +
        (competition.useSubsectors ? '        <th class="col-center" style="width: 10%">Podsektor</th>' : '') +
        '        <th style="width: 26%">Nazwisko i Imię</th>' +
        '        <th style="width: 20%">Drużyna / Indyw.</th>' +
        '        <th style="width: 17%">Koło / Klub</th>' +
        '        <th class="col-center" style="width: 10%">Nr leg.</th>' +
        '        <th style="width: 16%">Podpis</th>' +
        '      </tr>' +
        '    </thead>' +
        '    <tbody>' +
        rowsHtml +
        '    </tbody>' +
        '  </table>' +
        '</section>';
    }

    // Compliance summary
    var complianceHtml = '';
    if (Array.isArray(draw.compliance) && draw.compliance.length > 0) {
      var items = draw.compliance
        .map(function (c) {
          var mark = c.ok ? '✓' : '✗';
          return (
            '<li><span class="' +
            (c.ok ? 'print-ok' : 'print-err') +
            '">' +
            mark +
            '</span> <strong>' +
            escapeHtml(c.rule) +
            ':</strong> ' +
            escapeHtml(c.detail || '') +
            '</li>'
          );
        })
        .join('');
      complianceHtml =
        '<div class="print-compliance-box">' +
        '  <div class="print-compliance-title">Weryfikacja zgodności losowania z ZOSW Część 3</div>' +
        '  <ul>' +
        items +
        '</ul>' +
        '</div>';
    }

    var stageLabel = isComplete
      ? 'Etap 1 + 2: Pełne losowanie sektorów i stanowisk (ZOSW IX.3)'
      : 'Etap 1: Wylosowane sektory — oczekuje na losowanie stanowisk (ZOSW IX.3)';

    var timestampNote = draw.timestamp
      ? 'Data wygenerowania losowania: ' + new Date(draw.timestamp).toLocaleString('pl-PL') + ' • ★ oznacza stanowisko uprzywilejowane (ZOSW IX.6).'
      : '★ oznacza stanowisko uprzywilejowane (ZOSW IX.6).';

    return (
      '<div class="print-document">' +
      renderHeaderBlock(competition, 'LISTA LOSOWANIA — TURA ' + roundKey, stageLabel) +
      complianceHtml +
      sectorsHtml +
      renderSignaturesBlock('Sędzia Sekretarz', 'Sędzia Główny', timestampNote) +
      '</div>'
    );
  }

  /**
   * 2. Lista losowania treningu (Dzień 1 nieobowiązkowy / Dzień 2 obowiązkowy)
   */
  function renderTrainingSheet(competition, day) {
    if (!competition) {
      return '<div class="print-empty">Brak aktywnych zawodów do wydruku.</div>';
    }
    var dayNum = Number(day) === 2 ? 2 : 1;
    var dayKey = 'day' + dayNum;
    var draw = competition.training && competition.training[dayKey];
    var dayLabel =
      dayNum === 1
        ? 'DZIEŃ 1 — TRENING NIEOBOWIĄZKOWY (ZOSW VIII.7–10)'
        : 'DZIEŃ 2 — TRENING OBOWIĄZKOWY (ZOSW VIII.7–11)';

    if (!draw) {
      return (
        '<div class="print-document">' +
        renderHeaderBlock(competition, 'LISTA STANOWISK TRENINGOWYCH', dayLabel) +
        '<div class="print-empty">Nie przeprowadzono losowania dla: ' + escapeHtml(dayLabel) + '.</div>' +
        '</div>'
      );
    }

    var maps = buildMaps(competition);
    var layout = getLayoutSafe(competition);
    var pegLookup = buildPegLookup(layout);
    var day1Draw = dayNum === 2 && competition.training ? competition.training.day1 : null;
    var day1Sectors = (day1Draw && day1Draw.sectorAssignments) || {};
    var day1Pegs = (day1Draw && day1Draw.pegAssignments) || {};

    var sectorAssignments = draw.sectorAssignments || {};
    var pegAssignments = draw.pegAssignments || {};

    var bySector = {};
    for (var s = 0; s < layout.sectors.length; s++) {
      bySector[layout.sectors[s].letter] = [];
    }

    var ids = Object.keys(sectorAssignments);
    if (ids.length === 0) {
      ids = Object.keys(pegAssignments);
    }

    for (var i = 0; i < ids.length; i++) {
      var pid = ids[i];
      var pegNo = pegAssignments[pid] !== undefined ? Number(pegAssignments[pid]) : null;
      var pegInfo = pegNo !== null ? pegLookup[pegNo] || null : null;
      var secLetter = sectorAssignments[pid] || (pegInfo ? pegInfo.sector : 'A');
      if (!bySector[secLetter]) bySector[secLetter] = [];
      bySector[secLetter].push({
        pid: pid,
        participant: maps.participantsById[pid],
        peg: pegNo,
        pegInfo: pegInfo,
        prevSector: day1Sectors[pid] || null,
        prevPeg: day1Pegs[pid] !== undefined ? Number(day1Pegs[pid]) : null
      });
    }

    var sectorsHtml = '';
    for (var si = 0; si < layout.sectors.length; si++) {
      var sec = layout.sectors[si];
      var list = bySector[sec.letter] || [];
      list.sort(function (a, b) {
        if (a.peg !== null && b.peg !== null) return a.peg - b.peg;
        return fullName(a.participant).localeCompare(fullName(b.participant), 'pl');
      });

      var rowsHtml = '';
      for (var r = 0; r < list.length; r++) {
        var item = list[r];
        var p = item.participant;
        var prevInfo =
          item.prevSector || item.prevPeg !== null
            ? 'Sektor ' + (item.prevSector || '?') + (item.prevPeg !== null ? ', st. ' + item.prevPeg : '')
            : '—';

        rowsHtml +=
          '<tr>' +
          '  <td class="col-center col-num"><strong>' + (item.peg !== null ? escapeHtml(item.peg) : '—') + '</strong></td>' +
          '  <td><strong>' + escapeHtml(fullName(p)) + '</strong></td>' +
          '  <td>' + escapeHtml(teamLabel(p, maps.teamsById)) + '</td>' +
          '  <td>' + escapeHtml((p && p.club) || '—') + '</td>' +
          (dayNum === 2 ? '  <td class="col-center">' + escapeHtml(prevInfo) + '</td>' : '') +
          '  <td class="col-sig"></td>' +
          '</tr>';
      }

      if (list.length === 0) {
        rowsHtml =
          '<tr><td colspan="' + (dayNum === 2 ? 6 : 5) + '" class="col-center">Brak zawodników w tym sektorze.</td></tr>';
      }

      sectorsHtml +=
        '<section class="print-sector-block">' +
        '  <div class="print-sector-heading">' +
        '    <span>SEKTOR ' + escapeHtml(sec.letter) + ' (stanowiska ' + escapeHtml(sec.startPeg) + '–' + escapeHtml(sec.endPeg) + ')</span>' +
        '    <span class="print-sector-meta">Zawodników: ' + list.length + ' / ' + sec.pegsCount + '</span>' +
        '  </div>' +
        '  <table class="print-table">' +
        '    <thead>' +
        '      <tr>' +
        '        <th class="col-center" style="width: 11%">Nr stan.</th>' +
        '        <th style="width: 28%">Nazwisko i Imię</th>' +
        '        <th style="width: 22%">Drużyna / Indyw.</th>' +
        '        <th style="width: 19%">Koło / Klub</th>' +
        (dayNum === 2 ? '        <th class="col-center" style="width: 15%">Dzień 1 (weryfikacja)</th>' : '') +
        '        <th style="width: 15%">Obecność / Podpis</th>' +
        '      </tr>' +
        '    </thead>' +
        '    <tbody>' +
        rowsHtml +
        '    </tbody>' +
        '  </table>' +
        '</section>';
    }

    var complianceHtml = '';
    if (Array.isArray(draw.compliance) && draw.compliance.length > 0) {
      complianceHtml =
        '<div class="print-compliance-box">' +
        '  <div class="print-compliance-title">Zgodność losowania treningu z ZOSW Część 3 (Rozdz. VIII pkt 8–10)</div>' +
        '  <ul>' +
        draw.compliance
          .map(function (c) {
            return (
              '<li><span class="' +
              (c.ok ? 'print-ok' : 'print-err') +
              '">' +
              (c.ok ? '✓' : '✗') +
              '</span> <strong>' +
              escapeHtml(c.rule) +
              ':</strong> ' +
              escapeHtml(c.detail || '') +
              '</li>'
            );
          })
          .join('') +
        '  </ul>' +
        '</div>';
    }

    return (
      '<div class="print-document">' +
      renderHeaderBlock(competition, 'LISTA STANOWISK TRENINGOWYCH', dayLabel) +
      complianceHtml +
      sectorsHtml +
      renderSignaturesBlock(
        'Sędzia Sekretarz',
        'Sędzia Główny',
        'Zgodnie z ZOSW VIII.8–10 zawodnicy jednej drużyny trenują w tym samym sektorze, a w dniu treningu obowiązkowego następuje zmiana sektora (lub połowy sektora w kategorii kobiet).'
      ) +
      '</div>'
    );
  }

  /**
   * Pomocniczy renderer jednej Karty Startowej (wierne odwzorowanie ZOSW cz. 3 str. 23)
   */
  function renderSingleStartCard(competition, roundKey, item, maps) {
    var p = item.participant;
    var cat = getCategoryInfo(competition.category);
    var tName = teamLabel(p, maps.teamsById);
    var roundResults = (competition.results && competition.results[roundKey]) || {};
    var entry = roundResults[item.pid] || null;

    var hasRecordedResult =
      entry &&
      (entry.status !== 'ok' ||
        (entry.validWeightGrams !== undefined &&
          entry.validWeightGrams !== null &&
          entry.validWeightGrams !== '') ||
        entry.caughtZeroGrams);

    var valValid = '';
    var valUndersized = '';
    var valDoubleUndersized = '';
    var valAfterUndersized = '';
    var valDirty = '';
    var valFinal = '';
    var judgeNotes = entry && entry.notes ? String(entry.notes).trim() : '';

    if (hasRecordedResult) {
      if (entry.status && entry.status !== 'ok') {
        var statusLabel =
          entry.status === 'dsq_all'
            ? 'DSQ (całe zawody)'
            : entry.status === 'dsq_round'
            ? 'DSQ (tura)'
            : entry.status === 'dns'
            ? 'Nieobecny (NB)'
            : entry.status;
        valFinal = statusLabel;
        if (!judgeNotes) {
          judgeNotes = 'Status zawodnika: ' + statusLabel;
        }
      } else {
        var calc;
        if (ZOSW.Scoring && typeof ZOSW.Scoring.calculateNetWeight === 'function') {
          calc = ZOSW.Scoring.calculateNetWeight(entry);
        } else {
          var rawW =
            Number(entry.validWeightGrams || 0) === 0 && entry.caughtZeroGrams
              ? 5
              : Math.max(0, Number(entry.validWeightGrams) || 0);
          var underDed = 2 * Math.max(0, Number(entry.undersizedWeightGrams) || 0);
          var afterU = Math.max(0, rawW - underDed);
          var dirtyDed = entry.dirtyFishPenalty ? Math.round(afterU * 0.05) : 0;
          calc = {
            rawWeight: rawW,
            undersizedDeduction: underDed,
            dirtyDeduction: dirtyDed,
            finalWeight: Math.max(0, afterU - dirtyDed)
          };
        }
        var underRaw = Math.max(0, Number(entry.undersizedWeightGrams) || 0);
        var afterUnder = Math.max(0, calc.rawWeight - calc.undersizedDeduction);
        valValid = formatWeight(calc.rawWeight) + (entry.caughtZeroGrams && Number(entry.validWeightGrams || 0) === 0 ? ' (0g→5g)' : '');
        valUndersized = formatWeight(underRaw);
        valDoubleUndersized = formatWeight(calc.undersizedDeduction);
        valAfterUndersized = formatWeight(afterUnder);
        valDirty = formatWeight(calc.dirtyDeduction);
        valFinal = formatWeight(calc.finalWeight);
      }
    }

    var sectorDisplay = item.sector || '—';
    if (item.pegInfo && item.pegInfo.subsector) {
      sectorDisplay += ' (' + item.pegInfo.subsector + ')';
    }
    var pegDisplay =
      item.peg !== null
        ? String(item.peg) + (item.pegInfo && item.pegInfo.isPrivileged ? ' ★' : '')
        : '—';

    var dateDisplay = formatDateRange(competition);

    return (
      '<article class="start-card">' +
      '  <div class="sc-top-grid">' +
      '    <div class="sc-top-left">' +
      '      <div class="sc-field-line">Organizator: <span class="sc-dotted-val">' + escapeHtml(competition.organizer || '') + '</span></div>' +
      '      <div class="sc-pzw-title">Polski Związek Wędkarski</div>' +
      '      <div class="sc-field-line">Okręg: <span class="sc-dotted-val">' + escapeHtml(competition.district || '') + '</span></div>' +
      '    </div>' +
      '    <div class="sc-top-right">' +
      '      <div class="sc-comp-type">Zawody Spławikowe GPP/MP</div>' +
      '      <div class="sc-field-line">Nazwa zawodów: <span class="sc-dotted-val">' + escapeHtml(competition.name || '') + '</span></div>' +
      '      <div class="sc-field-line">Miejsce i data: <span class="sc-dotted-val">' + escapeHtml((competition.location || '') + (dateDisplay ? ', ' + dateDisplay : '')) + '</span></div>' +
      '    </div>' +
      '  </div>' +
      '' +
      '  <div class="sc-title-block">' +
      '    <div class="sc-title">KARTA STARTOWA</div>' +
      '    <div class="sc-subtitle">dyscyplina spławikowa</div>' +
      '  </div>' +
      '' +
      '  <div class="sc-meta-row">' +
      '    <span><em>Kategoria:</em> <strong>' + escapeHtml(cat.name) + '</strong></span>' +
      '    <span><em>Sektor:</em> <strong>' + escapeHtml(sectorDisplay) + '</strong></span>' +
      '    <span><em>Nr stanowiska:</em> <strong>' + escapeHtml(pegDisplay) + '</strong></span>' +
      '    <span><em>Nr tury:</em> <strong>' + escapeHtml(roundKey) + '</strong></span>' +
      '  </div>' +
      '' +
      '  <div class="sc-angler-block">' +
      '    <div class="sc-angler-line"><span class="sc-angler-label">Nazwisko i Imię zawodnika:</span> <span class="sc-angler-val">' + escapeHtml(fullName(p)) + '</span></div>' +
      '    <div class="sc-angler-line"><span class="sc-angler-label">Drużyna:</span> <span class="sc-angler-val">' + escapeHtml(tName) + (p && p.club ? ' (' + escapeHtml(p.club) + ')' : '') + '</span></div>' +
      '    <div class="sc-judge-row">' +
      '      <div class="sc-judge-name">Imię i nazwisko sędziego kontrolnego: <span class="sc-dotted-blank"></span></div>' +
      '      <div class="sc-judge-sig">' +
      '        <div class="sc-sig-dots"></div>' +
      '        <div class="sc-sig-label">podpis sędziego kontrolnego</div>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '' +
      '  <table class="sc-table">' +
      '    <tbody>' +
      '      <tr>' +
      '        <td class="sc-td-label">Waga złowionych ryb wymiarowych (gram)</td>' +
      '        <td class="sc-td-val">' + escapeHtml(valValid) + '</td>' +
      '      </tr>' +
      '      <tr>' +
      '        <td class="sc-td-label">Waga złowionych ryb niewymiarowych (gram)</td>' +
      '        <td class="sc-td-val">' + escapeHtml(valUndersized) + '</td>' +
      '      </tr>' +
      '      <tr>' +
      '        <td class="sc-td-label"><strong>Podwójna</strong> waga złowionych ryb niewymiarowych (gram)</td>' +
      '        <td class="sc-td-val">' + escapeHtml(valDoubleUndersized) + '</td>' +
      '      </tr>' +
      '      <tr>' +
      '        <td class="sc-td-label">Waga ryb wymiarowych<br>minus podwójna waga ryb niewymiarowych (gram)</td>' +
      '        <td class="sc-td-val">' + escapeHtml(valAfterUndersized) + '</td>' +
      '      </tr>' +
      '      <tr>' +
      '        <td class="sc-td-label">Punkty karne za ryby zabrudzone (5% pkt wagowych)</td>' +
      '        <td class="sc-td-val">' + escapeHtml(valDirty) + '</td>' +
      '      </tr>' +
      '      <tr class="sc-row-final">' +
      '        <td class="sc-td-label"><strong>Ostateczny wynik zawodnika - punkty wagowe (gram)</strong></td>' +
      '        <td class="sc-td-val"><strong>' + escapeHtml(valFinal) + '</strong></td>' +
      '      </tr>' +
      '    </tbody>' +
      '  </table>' +
      '' +
      '  <div class="sc-notes">' +
      '    <div class="sc-notes-title">Adnotacje sędziego kontrolnego dotyczące wykroczeń zawodnika</div>' +
      (judgeNotes
        ? '    <div class="sc-notes-filled">' + escapeHtml(judgeNotes) + '</div><div class="sc-note-line"></div>'
        : '    <div class="sc-note-line"></div><div class="sc-note-line"></div><div class="sc-note-line"></div>') +
      '  </div>' +
      '' +
      '  <div class="sc-bottom-sigs">' +
      '    <div class="sc-bottom-sig-box">' +
      '      <div class="sc-sig-dots"></div>' +
      '      <div class="sc-sig-label">podpis zawodnika</div>' +
      '    </div>' +
      '    <div class="sc-bottom-sig-box">' +
      '      <div class="sc-sig-dots"></div>' +
      '      <div class="sc-sig-label">podpis członka komisji sędziowskiej</div>' +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  /**
   * 3. Karty Startowe (ZOSW cz. 3, załącznik str. 23) — 2 karty na stronę A4
   */
  function renderStartCards(competition, round, participantId) {
    if (!competition) {
      return '<div class="print-empty">Brak aktywnych zawodów do wydruku kart startowych.</div>';
    }
    var roundKey = String(round || 1);
    var draw = competition.draws && competition.draws[roundKey];
    var maps = buildMaps(competition);
    var layout = getLayoutSafe(competition);
    var pegLookup = buildPegLookup(layout);

    var sectorAssignments = (draw && draw.sectorAssignments) || {};
    var pegAssignments = (draw && draw.pegAssignments) || {};

    var items = [];
    if (participantId) {
      var pSingle = maps.participantsById[participantId];
      if (!pSingle) {
        return '<div class="print-empty">Nie znaleziono wskazanego zawodnika.</div>';
      }
      var pegSingle = pegAssignments[participantId] !== undefined ? Number(pegAssignments[participantId]) : null;
      items.push({
        pid: participantId,
        participant: pSingle,
        sector: sectorAssignments[participantId] || (pegSingle !== null && pegLookup[pegSingle] ? pegLookup[pegSingle].sector : null),
        peg: pegSingle,
        pegInfo: pegSingle !== null ? pegLookup[pegSingle] || null : null
      });
    } else {
      var ids = Object.keys(sectorAssignments);
      if (ids.length === 0) {
        // Fallback to active confirmed non-reserve participants if draw isn't done yet
        var fallbackList = (competition.participants || []).filter(function (p) {
          return p.active !== false && p.confirmed !== false && !p.isReserve;
        });
        for (var f = 0; f < fallbackList.length; f++) {
          items.push({
            pid: fallbackList[f].id,
            participant: fallbackList[f],
            sector: null,
            peg: null,
            pegInfo: null
          });
        }
      } else {
        for (var i = 0; i < ids.length; i++) {
          var pid = ids[i];
          var pegNo = pegAssignments[pid] !== undefined ? Number(pegAssignments[pid]) : null;
          items.push({
            pid: pid,
            participant: maps.participantsById[pid],
            sector: sectorAssignments[pid] || null,
            peg: pegNo,
            pegInfo: pegNo !== null ? pegLookup[pegNo] || null : null
          });
        }
      }

      items.sort(function (a, b) {
        if (a.peg !== null && b.peg !== null) return a.peg - b.peg;
        if (a.sector !== b.sector) return String(a.sector || '').localeCompare(String(b.sector || ''), 'pl');
        return fullName(a.participant).localeCompare(fullName(b.participant), 'pl');
      });
    }

    if (items.length === 0) {
      return '<div class="print-empty">Brak zawodników do wygenerowania Kart Startowych dla Tury ' + escapeHtml(roundKey) + '.</div>';
    }

    // Group 2 cards per A4 page
    var pagesHtml = '';
    for (var idx = 0; idx < items.length; idx += 2) {
      var firstCard = renderSingleStartCard(competition, roundKey, items[idx], maps);
      var secondCard =
        idx + 1 < items.length
          ? '<div class="sc-cut-line"><span>✂ linia cięcia</span></div>' +
            renderSingleStartCard(competition, roundKey, items[idx + 1], maps)
          : '';
      var isLastPage = idx + 2 >= items.length;
      pagesHtml +=
        '<div class="start-cards-page' + (isLastPage ? ' start-cards-page-last' : '') + '">' +
        firstCard +
        secondCard +
        '</div>';
    }

    return '<div class="print-start-cards-container">' + pagesHtml + '</div>';
  }

  function statusBadgeText(status, caughtZeroGrams, rawWeight) {
    if (status === 'dsq_all') return 'DSQ (zawody)';
    if (status === 'dsq_round') return 'DSQ (tura)';
    if (status === 'dns') return 'NB (nieobecny)';
    if (status === 'nkl') return 'NKL';
    if (caughtZeroGrams && Number(rawWeight || 0) === 5) return '0g→5g';
    return 'OK';
  }

  function renderUnitTableHtml(unit, maps, competition, roundKey) {
    var unitId = unit.unitId || unit.id || unit.name || unit.sector || '';
    var rows = unit.rows || unit.entries || unit.standings || [];
    var roundResults = (competition.results && competition.results[roundKey]) || {};

    var rowsHtml = '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var pid = r.participantId || (r.participant && r.participant.id) || null;
      var p = (pid && maps.participantsById[pid]) || r.participant || null;
      var entry = (pid && roundResults[pid]) || {};
      var isBal = Boolean(r.isBalancingRow);
      var status = r.status || entry.status || 'ok';

      var rawW = r.rawWeight !== undefined ? r.rawWeight : entry.validWeightGrams;
      var finalW = r.finalWeight !== undefined ? r.finalWeight : r.weight;
      var underDed = r.undersizedDeduction !== undefined ? r.undersizedDeduction : 0;
      var dirtyDed = r.dirtyDeduction !== undefined ? r.dirtyDeduction : 0;
      var totalWeightPenalty = Number(underDed || 0) + Number(dirtyDed || 0);
      var basePts = r.baseSectorPoints !== undefined ? r.baseSectorPoints : r.sectorPoints;
      var penPts = r.sectorPenaltyPoints !== undefined ? r.sectorPenaltyPoints : Number(entry.sectorPenaltyPoints || 0);
      var totalPts = r.totalSectorPoints !== undefined ? r.totalSectorPoints : r.sectorPoints;
      var placeDisplay =
        status === 'dsq_round' || status === 'dsq_all'
          ? 'DSQ'
          : status === 'dns'
          ? 'NB'
          : isBal
          ? 'Wyr.'
          : r.rank !== undefined && r.rank !== null
          ? formatNumber(r.rank)
          : formatNumber(basePts);

      var noteParts = [];
      if (isBal) noteParts.push('Zawodnik wyrównawczy (ZOSW III.9)');
      if (status !== 'ok') noteParts.push(statusBadgeText(status));
      if (entry.caughtZeroGrams && Number(entry.validWeightGrams || 0) === 0 && status === 'ok') {
        noteParts.push('0g→5g (XII.6)');
      }
      var rowNote = r.notes || entry.notes;
      if (rowNote) noteParts.push(rowNote);

      rowsHtml +=
        '<tr' + (isBal ? ' class="print-row-balancing"' : status !== 'ok' ? ' class="print-row-muted"' : '') + '>' +
        '  <td class="col-center col-num"><strong>' + escapeHtml(placeDisplay) + '</strong></td>' +
        '  <td class="col-center col-num">' + escapeHtml(r.peg !== undefined && r.peg !== null ? r.peg : '—') + '</td>' +
        '  <td><strong>' + escapeHtml(fullName(p)) + '</strong>' + (isBal ? ' <span class="print-tag">[wyrównawczy]</span>' : '') + '</td>' +
        '  <td>' + escapeHtml(teamLabel(p, maps.teamsById)) + '</td>' +
        '  <td class="col-right col-num">' + (status === 'ok' ? escapeHtml(formatWeight(rawW || 0)) : '—') + '</td>' +
        '  <td class="col-right col-num">' + (totalWeightPenalty > 0 ? '-' + escapeHtml(formatWeight(totalWeightPenalty)) : '0') + '</td>' +
        '  <td class="col-right col-num"><strong>' + (status === 'ok' ? escapeHtml(formatWeight(finalW || 0)) : '0') + '</strong></td>' +
        '  <td class="col-right col-num">' + escapeHtml(formatNumber(basePts)) + '</td>' +
        '  <td class="col-right col-num">' + (penPts > 0 ? '+' + escapeHtml(formatNumber(penPts)) : '0') + '</td>' +
        '  <td class="col-right col-num"><strong>' + escapeHtml(isBal ? '—' : formatNumber(totalPts)) + '</strong></td>' +
        '  <td class="col-small">' + escapeHtml(noteParts.join('; ') || '—') + '</td>' +
        '</tr>';
    }

    if (rows.length === 0) {
      rowsHtml = '<tr><td colspan="11" class="col-center">Brak sklasyfikowanych zawodników.</td></tr>';
    }

    var isSub = unit.isSubsector !== undefined ? Boolean(unit.isSubsector) : Boolean(competition.useSubsectors);
    var unitTitle = isSub ? 'PODSEKTOR ' + unitId : 'SEKTOR ' + unitId;
    var activeCount = unit.activeCount !== undefined ? unit.activeCount : rows.length;

    return (
      '<section class="print-sector-block">' +
      '  <div class="print-sector-heading">' +
      '    <span>' + escapeHtml(unitTitle) + '</span>' +
      '    <span class="print-sector-meta">Zawodników w zestawieniu: ' + escapeHtml(activeCount) + '</span>' +
      '  </div>' +
      '  <table class="print-table print-table-compact">' +
      '    <thead>' +
      '      <tr>' +
      '        <th class="col-center" style="width: 6%">M-ce</th>' +
      '        <th class="col-center" style="width: 6%">Stan.</th>' +
      '        <th style="width: 21%">Nazwisko i Imię</th>' +
      '        <th style="width: 17%">Drużyna</th>' +
      '        <th class="col-right" style="width: 8%">Waga [g]</th>' +
      '        <th class="col-right" style="width: 7%">Kary [g]</th>' +
      '        <th class="col-right" style="width: 9%">Wynik [g]</th>' +
      '        <th class="col-right" style="width: 6%">Pkt</th>' +
      '        <th class="col-right" style="width: 6%">Karne</th>' +
      '        <th class="col-right" style="width: 7%">Suma</th>' +
      '        <th style="width: 13%">Uwagi</th>' +
      '      </tr>' +
      '    </thead>' +
      '    <tbody>' +
      rowsHtml +
      '    </tbody>' +
      '  </table>' +
      '</section>'
    );
  }

  function renderTeamRoundTableHtml(teamRound, maps) {
    if (!Array.isArray(teamRound) || teamRound.length === 0) {
      return '';
    }
    var rowsHtml = '';
    for (var i = 0; i < teamRound.length; i++) {
      var t = teamRound[i];
      var teamObj = (t.teamId && maps.teamsById[t.teamId]) || t.team || {};
      var teamName = t.teamName || teamObj.name || '—';
      var club = t.club || teamObj.club || '—';
      var rank = t.rank !== undefined ? t.rank : i + 1;
      var exAequo = t.exAequo ? ' ex aequo' : '';
      var pts = t.totalSectorPoints !== undefined ? t.totalSectorPoints : t.points;
      var wt = t.totalWeight !== undefined ? t.totalWeight : t.weight;
      var missing = Number(t.missingSlots || 0);

      rowsHtml +=
        '<tr>' +
        '  <td class="col-center col-num"><strong>' + escapeHtml(rank) + escapeHtml(exAequo) + '</strong></td>' +
        '  <td><strong>' + escapeHtml(teamName) + '</strong></td>' +
        '  <td>' + escapeHtml(club) + '</td>' +
        '  <td class="col-right col-num"><strong>' + escapeHtml(formatNumber(pts)) + '</strong></td>' +
        '  <td class="col-right col-num">' + escapeHtml(formatWeight(wt || 0)) + '</td>' +
        '  <td class="col-small">' + (missing > 0 ? 'Brak ' + missing + ' zaw. (kara wg XII.18)' : 'Pełny skład') + '</td>' +
        '</tr>';
    }

    return (
      '<section class="print-sector-block">' +
      '  <div class="print-sector-heading">' +
      '    <span>KLASYFIKACJA DRUŻYNOWA TURY</span>' +
      '    <span class="print-sector-meta">Drużyn: ' + teamRound.length + '</span>' +
      '  </div>' +
      '  <table class="print-table">' +
      '    <thead>' +
      '      <tr>' +
      '        <th class="col-center" style="width: 10%">Miejsce</th>' +
      '        <th style="width: 30%">Drużyna</th>' +
      '        <th style="width: 24%">Koło / Klub</th>' +
      '        <th class="col-right" style="width: 12%">Pkt sektorowe</th>' +
      '        <th class="col-right" style="width: 12%">Waga [g]</th>' +
      '        <th style="width: 12%">Skład</th>' +
      '      </tr>' +
      '    </thead>' +
      '    <tbody>' +
      rowsHtml +
      '    </tbody>' +
      '  </table>' +
      '</section>'
    );
  }

  /**
   * 4. Protokół wyników (pojedyncza tura lub pełny protokół końcowy zawodów)
   */
  function renderResultsProtocol(competition, round) {
    if (!competition) {
      return '<div class="print-empty">Brak aktywnych zawodów do wydruku protokołu.</div>';
    }
    if (!ZOSW.Scoring) {
      return '<div class="print-empty">Moduł obliczeniowy ZOSW.Scoring nie został załadowany.</div>';
    }

    var maps = buildMaps(competition);

    // Single round protocol
    if (round !== undefined && round !== null && String(round).trim() !== '') {
      var roundNum = Number(round);
      var roundKey = String(roundNum);
      var roundData = ZOSW.Scoring.calculateRoundStandings(competition, roundNum);
      if (!roundData || !Array.isArray(roundData.units) || roundData.units.length === 0) {
        return (
          '<div class="print-document">' +
          renderHeaderBlock(competition, 'PROTOKÓŁ WYNIKÓW — TURA ' + roundKey, 'Brak wyników do wygenerowania') +
          '<div class="print-empty">Dla Tury ' + escapeHtml(roundKey) + ' nie wylosowano jeszcze stanowisk lub brak zawodników.</div>' +
          '</div>'
        );
      }

      var unitsHtml = '';
      for (var u = 0; u < roundData.units.length; u++) {
        unitsHtml += renderUnitTableHtml(roundData.units[u], maps, competition, roundKey);
      }

      var teamRoundHtml = renderTeamRoundTableHtml(roundData.teamRound, maps);

      return (
        '<div class="print-document">' +
        renderHeaderBlock(
          competition,
          'PROTOKÓŁ WYNIKÓW — TURA ' + roundKey,
          'Klasyfikacja sektorowa i drużynowa wg ZOSW Część 3 (Rozdz. XII–XIII) • Maks. obsada sektora/podsektora: ' +
            escapeHtml(roundData.maxUnitSize || 0)
        ) +
        unitsHtml +
        teamRoundHtml +
        renderSignaturesBlock(
          'Sędzia Sekretarz',
          'Sędzia Główny',
          'Godzina publikacji wyników (ZOSW XII.25): ..............................'
        ) +
        '</div>'
      );
    }

    // Full overall protocol
    var overall = ZOSW.Scoring.calculateOverallStandings(competition);
    var roundsCalc = (overall && overall.roundsCalculated) || [];
    var individual = (overall && overall.individual) || [];
    var teamOverall = (overall && overall.team) || [];

    if (roundsCalc.length === 0) {
      return (
        '<div class="print-document">' +
        renderHeaderBlock(competition, 'OFICJALNY PROTOKÓŁ KOŃCOWY ZAWODÓW', 'Brak rozegranych tur') +
        '<div class="print-empty">Nie wylosowano jeszcze żadnej tury zawodów.</div>' +
        '</div>'
      );
    }

    // Individual standings table
    var roundHeadersInd = roundsCalc
      .map(function (rNum) {
        return '<th class="col-center">Tura ' + escapeHtml(rNum) + '<br><span class="th-sub">pkt / waga</span></th>';
      })
      .join('');

    var indRowsHtml = '';
    for (var i = 0; i < individual.length; i++) {
      var row = individual[i];
      var p = (row.participantId && maps.participantsById[row.participantId]) || row.participant || null;
      var isNkl = row.status === 'nkl' || row.status === 'dsq_all';
      var rankText = isNkl
        ? 'NKL'
        : String(row.rank !== undefined && row.rank !== null ? row.rank : i + 1) + (row.exAequo ? ' ex' : '');

      var perRoundCells = roundsCalc
        .map(function (rNum) {
          var rd = (row.rounds && (row.rounds[rNum] || row.rounds[String(rNum)])) || null;
          if (!rd) return '<td class="col-center col-num">—</td>';
          var ptsStr = rd.totalSectorPoints !== undefined ? formatNumber(rd.totalSectorPoints) : '—';
          var wStr = rd.finalWeight !== undefined ? formatWeight(rd.finalWeight) + ' g' : '0 g';
          return '<td class="col-center col-num">' + escapeHtml(ptsStr) + ' / ' + escapeHtml(wStr) + '</td>';
        })
        .join('');

      var noteText = '';
      if (row.status === 'dsq_all') noteText = 'DSQ (całe zawody)';
      else if (row.status === 'nkl') noteText = row.nklReason || 'NKL (ZOSW XII.20)';
      else if (row.isSingleRoundReserve || row.isReserveSingleRound) noteText = 'Rezerwowy — 1 tura (XII.24)';
      else if (row.exAequo) noteText = 'ex aequo (XII.22)';

      indRowsHtml +=
        '<tr' + (isNkl ? ' class="print-row-muted"' : '') + '>' +
        '  <td class="col-center col-num"><strong>' + escapeHtml(rankText) + '</strong></td>' +
        '  <td><strong>' + escapeHtml(fullName(p)) + '</strong></td>' +
        '  <td>' + escapeHtml(teamLabel(p, maps.teamsById)) + '</td>' +
        '  <td>' + escapeHtml((p && p.club) || '—') + '</td>' +
        perRoundCells +
        '  <td class="col-right col-num"><strong>' + escapeHtml(formatNumber(row.totalSectorPoints)) + '</strong></td>' +
        '  <td class="col-right col-num"><strong>' + escapeHtml(formatWeight(row.totalWeight || 0)) + '</strong></td>' +
        '  <td class="col-right col-num">' + escapeHtml(formatWeight(row.bestRoundWeight || 0)) + '</td>' +
        '  <td class="col-small">' + escapeHtml(noteText || '—') + '</td>' +
        '</tr>';
    }

    var indSectionHtml =
      '<section class="print-sector-block">' +
      '  <div class="print-sector-heading">' +
      '    <span>KLASYFIKACJA INDYWIDUALNA KOŃCOWA</span>' +
      '    <span class="print-sector-meta">Rozegrane tury: ' + escapeHtml(roundsCalc.join(', ')) + ' • Zawodników: ' + individual.length + '</span>' +
      '  </div>' +
      '  <table class="print-table print-table-compact">' +
      '    <thead>' +
      '      <tr>' +
      '        <th class="col-center" style="width: 7%">M-ce</th>' +
      '        <th style="width: 20%">Nazwisko i Imię</th>' +
      '        <th style="width: 16%">Drużyna</th>' +
      '        <th style="width: 14%">Koło / Klub</th>' +
      roundHeadersInd +
      '        <th class="col-right" style="width: 8%">Suma pkt</th>' +
      '        <th class="col-right" style="width: 9%">Suma [g]</th>' +
      '        <th class="col-right" style="width: 8%">Najw. [g]</th>' +
      '        <th style="width: 10%">Uwagi</th>' +
      '      </tr>' +
      '    </thead>' +
      '    <tbody>' +
      (indRowsHtml || '<tr><td colspan="' + (8 + roundsCalc.length) + '" class="col-center">Brak sklasyfikowanych zawodników.</td></tr>') +
      '    </tbody>' +
      '  </table>' +
      '</section>';

    // Team overall standings table
    var teamSectionHtml = '';
    if (teamOverall.length > 0) {
      var roundHeadersTeam = roundsCalc
        .map(function (rNum) {
          return '<th class="col-center">Tura ' + escapeHtml(rNum) + '<br><span class="th-sub">pkt / waga</span></th>';
        })
        .join('');

      var teamRowsHtml = '';
      for (var ti = 0; ti < teamOverall.length; ti++) {
        var tr = teamOverall[ti];
        var tObj = (tr.teamId && maps.teamsById[tr.teamId]) || tr.team || {};
        var tRank = String(tr.rank !== undefined && tr.rank !== null ? tr.rank : ti + 1) + (tr.exAequo ? ' ex' : '');

        var tPerRoundCells = roundsCalc
          .map(function (rNum) {
            var rd = (tr.rounds && (tr.rounds[rNum] || tr.rounds[String(rNum)])) || null;
            if (!rd) return '<td class="col-center col-num">—</td>';
            var ptsStr = rd.totalSectorPoints !== undefined ? formatNumber(rd.totalSectorPoints) : '—';
            var wStr = rd.totalWeight !== undefined ? formatWeight(rd.totalWeight) + ' g' : '0 g';
            return '<td class="col-center col-num">' + escapeHtml(ptsStr) + ' / ' + escapeHtml(wStr) + '</td>';
          })
          .join('');

        teamRowsHtml +=
          '<tr>' +
          '  <td class="col-center col-num"><strong>' + escapeHtml(tRank) + '</strong></td>' +
          '  <td><strong>' + escapeHtml(tr.teamName || tObj.name || '—') + '</strong></td>' +
          '  <td>' + escapeHtml(tr.club || tObj.club || '—') + '</td>' +
          tPerRoundCells +
          '  <td class="col-right col-num"><strong>' + escapeHtml(formatNumber(tr.totalSectorPoints)) + '</strong></td>' +
          '  <td class="col-right col-num"><strong>' + escapeHtml(formatWeight(tr.totalWeight || 0)) + '</strong></td>' +
          '  <td class="col-right col-num">' + escapeHtml(formatWeight(tr.bestRoundWeight || 0)) + '</td>' +
          '</tr>';
      }

      teamSectionHtml =
        '<section class="print-sector-block">' +
        '  <div class="print-sector-heading">' +
        '    <span>KLASYFIKACJA DRUŻYNOWA KOŃCOWA</span>' +
        '    <span class="print-sector-meta">Drużyn: ' + teamOverall.length + '</span>' +
        '  </div>' +
        '  <table class="print-table print-table-compact">' +
        '    <thead>' +
        '      <tr>' +
        '        <th class="col-center" style="width: 8%">M-ce</th>' +
        '        <th style="width: 26%">Drużyna</th>' +
        '        <th style="width: 20%">Koło / Klub</th>' +
        roundHeadersTeam +
        '        <th class="col-right" style="width: 10%">Suma pkt</th>' +
        '        <th class="col-right" style="width: 10%">Suma [g]</th>' +
        '        <th class="col-right" style="width: 10%">Najw. [g]</th>' +
        '      </tr>' +
        '    </thead>' +
        '    <tbody>' +
        teamRowsHtml +
        '    </tbody>' +
        '  </table>' +
        '</section>';
    }

    // Per-round sector breakdowns
    var breakdownsHtml = '';
    for (var ri = 0; ri < roundsCalc.length; ri++) {
      var rNum = roundsCalc[ri];
      var rKey = String(rNum);
      var rStandings = ZOSW.Scoring.calculateRoundStandings(competition, rNum);
      if (rStandings && Array.isArray(rStandings.units) && rStandings.units.length > 0) {
        breakdownsHtml +=
          '<div class="print-page-break-before">' +
          '  <h2 class="print-section-h2">Zestawienie sektorowe — Tura ' + escapeHtml(rKey) + '</h2>';
        for (var ui = 0; ui < rStandings.units.length; ui++) {
          breakdownsHtml += renderUnitTableHtml(rStandings.units[ui], maps, competition, rKey);
        }
        breakdownsHtml += '</div>';
      }
    }

    return (
      '<div class="print-document">' +
      renderHeaderBlock(
        competition,
        'OFICJALNY PROTOKÓŁ KOŃCOWY ZAWODÓW',
        'Klasyfikacja końcowa wg ZOSW Część 3 (12.09.2026) — tury: ' + roundsCalc.join(', ')
      ) +
      indSectionHtml +
      teamSectionHtml +
      renderSignaturesBlock(
        'Sędzia Sekretarz (podpis i pieczęć)',
        'Sędzia Główny (podpis i pieczęć)',
        'Data i godzina publikacji wyników (ZOSW XII.25): ..............................................'
      ) +
      breakdownsHtml +
      '</div>'
    );
  }

  /**
   * 5. Drukowanie bez popupów przez #print-root i window.print() (100% file:// Chrome)
   */
  function printHtml(title, bodyHtml) {
    if (typeof document === 'undefined') {
      return false;
    }
    var printRoot = document.getElementById('print-root');
    if (!printRoot) {
      printRoot = document.createElement('div');
      printRoot.id = 'print-root';
      document.body.appendChild(printRoot);
    }

    printRoot.innerHTML = bodyHtml || '';

    var prevTitle = document.title;
    if (title) {
      document.title = String(title);
    }

    var restored = false;
    function restoreTitle() {
      if (restored) return;
      restored = true;
      document.title = prevTitle;
      if (typeof window !== 'undefined' && window.removeEventListener) {
        window.removeEventListener('afterprint', restoreTitle);
      }
    }

    if (typeof window !== 'undefined') {
      if (window.addEventListener) {
        window.addEventListener('afterprint', restoreTitle);
      }
      if (typeof window.print === 'function') {
        window.print();
      }
      // Chrome blocks during window.print(), so restoring immediately after is safe,
      // while afterprint listener covers async print dialogs.
      setTimeout(restoreTitle, 300);
    } else {
      restoreTitle();
    }

    return true;
  }

  ZOSW.Print = {
    printHtml: printHtml,
    renderDrawSheet: renderDrawSheet,
    renderTrainingSheet: renderTrainingSheet,
    renderStartCards: renderStartCards,
    renderResultsProtocol: renderResultsProtocol
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ZOSW.Print;
  }
})(typeof window !== 'undefined' ? window : globalThis);
