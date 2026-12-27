/* ==========================================================================
   ZOSW Spławik — Application Controller (window.ZOSW.App)
   100% file:// compatible classic script, delegated events & live weigh-in
   ========================================================================== */
(function (global) {
  'use strict';

  var ZOSW = (global.ZOSW = global.ZOSW || {});
  var SECTOR_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

  var appState = null;
  var uiState = {
    activeTab: 'zawody',
    participantFilter: 'all',
    participantSearch: '',
    drawRound: 1,
    drawSectorFilter: 'ALL',
    resultsSubtab: 'weighin',
    resultsRound: 1,
    history: {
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
    },
    modal: null,
    toasts: [],
    lastSavedAt: ''
  };
  var toastCounter = 0;

  function getActiveComp() {
    if (!ZOSW.Store || typeof ZOSW.Store.getActiveCompetition !== 'function') return null;
    return ZOSW.Store.getActiveCompetition(appState);
  }

  function getHistoryContext(comp) {
    return {
      state: appState,
      comp: comp,
      uiState: uiState,
      render: render,
      markSaved: markSaved,
      showToast: showToast,
      ensureCompetitionStructure: ensureCompetitionStructure
    };
  }

  function markSaved() {
    var now = new Date();
    uiState.lastSavedAt = now.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    if (ZOSW.Store && typeof ZOSW.Store.saveState === 'function') {
      ZOSW.Store.saveState(appState);
    }
  }

  function render() {
    var root = document.getElementById('app-root');
    if (!root || !ZOSW.UI) return;
    root.innerHTML = ZOSW.UI.renderApp(appState, uiState);
  }

  function updateToastsDom() {
    var existing = document.querySelector('.toast-container');
    if (uiState.toasts.length === 0) {
      if (existing) existing.remove();
      return;
    }
    var html = uiState.toasts.map(function (t) {
      return '<div class="toast toast-' + ZOSW.UI.escapeHtml(t.kind || 'info') + '">' + ZOSW.UI.escapeHtml(t.message) + '</div>';
    }).join('');
    if (existing) {
      existing.innerHTML = html;
    } else {
      var div = document.createElement('div');
      div.className = 'toast-container';
      div.innerHTML = html;
      var shell = document.querySelector('.app-shell') || document.body;
      shell.appendChild(div);
    }
  }

  function showToast(message, kind) {
    var id = ++toastCounter;
    uiState.toasts.push({ id: id, message: message, kind: kind || 'info' });
    if (uiState.toasts.length > 4) uiState.toasts.shift();
    updateToastsDom();
    setTimeout(function () {
      uiState.toasts = uiState.toasts.filter(function (t) { return t.id !== id; });
      updateToastsDom();
    }, 3800);
  }

  function ensureCompetitionStructure(comp) {
    if (!comp) return;
    comp.teams = comp.teams || [];
    comp.participants = comp.participants || [];
    comp.sectors = comp.sectors || [];
    comp.extraPrivilegedPegs = comp.extraPrivilegedPegs || [];
    comp.training = comp.training || { day1: null, day2: null };
    comp.draws = comp.draws || { '1': null, '2': null, '3': null };
    comp.results = comp.results || { '1': {}, '2': {}, '3': {} };
    comp.substitutions = comp.substitutions || [];
  }

  function buildSectorsArray(count, pegsPerSector, existing) {
    var result = [];
    var prev = existing || [];
    for (var i = 0; i < count; i++) {
      var letter = SECTOR_LETTERS[i] || ('S' + (i + 1));
      var old = prev[i];
      result.push({
        letter: letter,
        pegsCount: old && old.pegsCount ? Number(old.pegsCount) : pegsPerSector,
        neutralZoneAfter: i < count - 1 ? !!(old && old.neutralZoneAfter) : false
      });
    }
    return result;
  }

  /* ========================================================================
     Live Age Validation (in-place without re-render)
     ======================================================================== */
  function handleLiveAgeCheck(inputEl) {
    var comp = getActiveComp();
    var fb = document.getElementById('live-age-feedback');
    if (!comp || !fb) return;
    var raw = (inputEl.value || '').trim();
    if (!raw || raw.length < 4) {
      fb.textContent = '';
      fb.className = 'form-hint';
      return;
    }
    var by = parseInt(raw, 10);
    var startYear = comp.date && /^\d{4}/.test(comp.date) ? parseInt(comp.date.slice(0, 4), 10) : new Date().getFullYear();
    if (ZOSW.Store && typeof ZOSW.Store.validateAgeForCategory === 'function') {
      var res = ZOSW.Store.validateAgeForCategory(by, startYear, comp.category);
      fb.textContent = (res.ok ? '✓ ' : '⚠ ') + (res.message || ('Wiek: ' + res.age + ' lat'));
      fb.className = 'form-hint ' + (res.ok ? 'text-success' : 'text-danger');
    }
  }

  /* ========================================================================
     Live Weigh-In Update (in-place DOM update, keeps focus!)
     ======================================================================== */
  function handleWeighFieldChange(el) {
    var comp = getActiveComp();
    if (!comp) return;
    ensureCompetitionStructure(comp);

    var round = Number(el.getAttribute('data-round')) || 1;
    var rKey = String(round);
    var pid = el.getAttribute('data-participant');
    var field = el.getAttribute('data-weigh-field');
    if (!pid || !field) return;

    comp.results[rKey] = comp.results[rKey] || {};
    var entry = comp.results[rKey][pid];
    if (!entry) {
      entry = {
        validWeightGrams: 0,
        caughtZeroGrams: false,
        undersizedWeightGrams: 0,
        dirtyFishPenalty: false,
        sectorPenaltyPoints: 0,
        status: 'ok',
        notes: ''
      };
      comp.results[rKey][pid] = entry;
    }

    if (el.type === 'checkbox') {
      entry[field] = !!el.checked;
    } else if (el.type === 'number') {
      var num = parseFloat(el.value);
      entry[field] = isFinite(num) && num >= 0 ? num : 0;
    } else {
      entry[field] = el.value;
    }

    markSaved();
    refreshWeighInLiveCells(comp, round);
  }

  function cssEscapeSafe(str) {
    if (global.CSS && typeof global.CSS.escape === 'function') {
      return global.CSS.escape(String(str));
    }
    return String(str).replace(/[^a-zA-Z0-9_-]/g, '\\$&');
  }

  function refreshWeighInLiveCells(comp, round) {
    if (!ZOSW.Scoring) return;
    var rKey = String(round);
    var standings = null;
    if (typeof ZOSW.Scoring.calculateRoundStandings === 'function') {
      try {
        standings = ZOSW.Scoring.calculateRoundStandings(comp, round);
      } catch (e) {}
    }
    var byP = (standings && standings.byParticipant) || {};
    var draw = comp.draws && comp.draws[rKey];
    var pids = draw && draw.pegAssignments ? Object.keys(draw.pegAssignments) : [];

    for (var i = 0; i < pids.length; i++) {
      var pid = pids[i];
      var escPid = cssEscapeSafe(pid);
      var entry = (comp.results && comp.results[rKey] && comp.results[rKey][pid]) || {
        validWeightGrams: 0, caughtZeroGrams: false, undersizedWeightGrams: 0,
        dirtyFishPenalty: false, sectorPenaltyPoints: 0, status: 'ok', notes: ''
      };

      var netEl = document.querySelector('[data-live-net="' + escPid + '"]');
      if (netEl && typeof ZOSW.Scoring.calculateNetWeight === 'function') {
        var calc = ZOSW.Scoring.calculateNetWeight(entry);
        netEl.textContent = ZOSW.UI.formatWeight(calc.finalWeight);
      }

      var ptsEl = document.querySelector('[data-live-pts="' + escPid + '"]');
      var rowEl = document.querySelector('[data-weigh-row="' + escPid + '"]');
      var isDsq = entry.status === 'dsq_round' || entry.status === 'dsq_all';
      if (rowEl) {
        rowEl.classList.toggle('row-dsq', isDsq);
      }
      if (ptsEl) {
        var st = byP[pid];
        var ptsVal = st ? (st.totalSectorPoints !== undefined ? st.totalSectorPoints : st.sectorPoints) : null;
        ptsEl.textContent = ptsVal !== null ? ZOSW.UI.formatPoints(ptsVal) : '—';
        ptsEl.className = 'points-pill' + (isDsq ? ' is-dsq' : (ptsVal === 1 ? ' top-1' : (ptsVal === 2 ? ' top-2' : (ptsVal === 3 ? ' top-3' : ''))));
      }
    }

    var saveSpan = document.querySelector('.save-indicator span:last-child');
    if (saveSpan && uiState.lastSavedAt) {
      saveSpan.textContent = 'Zapisano lokalnie (' + uiState.lastSavedAt + ')';
    }
  }

  /* ========================================================================
     Print Helpers
     ======================================================================== */
  function safePrint(title, bodyHtml) {
    if (!ZOSW.Print || typeof ZOSW.Print.printHtml !== 'function') {
      showToast('Moduł wydruku (ZOSW.Print) nie jest dostępny.', 'error');
      return;
    }
    ZOSW.Print.printHtml(title, bodyHtml);
  }

  /* ========================================================================
     Action Dispatcher (Clicks)
     ======================================================================== */
  function handleClick(e) {
    var target = e.target.closest('[data-action]');
    if (!target) return;
    var action = target.getAttribute('data-action');
    var comp = getActiveComp();

    if (action === 'modal-backdrop') {
      if (e.target === target) {
        uiState.modal = null;
        render();
      }
      return;
    }
    if (action === 'close-modal') {
      uiState.modal = null;
      render();
      return;
    }

    // Navigation
    if (action === 'switch-tab') {
      uiState.activeTab = target.getAttribute('data-tab') || 'zawody';
      render();
      return;
    }

    // Historia 2026 actions (work with or without active competition)
    if (action.indexOf('history-') === 0 && ZOSW.HistoryUI && typeof ZOSW.HistoryUI.handleClick === 'function') {
      if (ZOSW.HistoryUI.handleClick(action, target, getHistoryContext(comp))) {
        return;
      }
    }

    // Top Header Actions
    if (action === 'open-new-comp') {
      uiState.modal = { type: 'new-comp' };
      render();
      return;
    }
    if (action === 'load-demo') {
      if (!ZOSW.Store || typeof ZOSW.Store.createDemoCompetition !== 'function') {
        showToast('Funkcja createDemoCompetition nie jest dostępna.', 'error');
        return;
      }
      var demo = ZOSW.Store.createDemoCompetition();
      // Ensure unique ID if already loaded once
      var dup = (appState.competitions || []).some(function (c) { return c.id === demo.id; });
      if (dup && typeof ZOSW.Store.uid === 'function') {
        demo.id = ZOSW.Store.uid('comp');
      }
      appState.competitions = appState.competitions || [];
      appState.competitions.push(demo);
      appState.activeCompetitionId = demo.id;
      uiState.drawRound = 1;
      uiState.resultsRound = 1;
      uiState.drawSectorFilter = 'ALL';
      if (uiState.activeTab === 'przepisy') uiState.activeTab = 'zawody';
      markSaved();
      render();
      showToast('Załadowano przykładowe zawody: ' + demo.name, 'success');
      return;
    }
    if (action === 'export-backup') {
      if (!ZOSW.Store || typeof ZOSW.Store.exportBackupJson !== 'function') return;
      var jsonStr = ZOSW.Store.exportBackupJson(appState);
      var blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'zosw-splawik-kopia-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Wyeksportowano kopię zapasową JSON.', 'success');
      return;
    }
    if (action === 'trigger-import-backup') {
      var fileInput = document.getElementById('backup-file-input');
      if (fileInput) fileInput.click();
      return;
    }

    // Competition list actions
    if (action === 'select-competition') {
      var selId = target.getAttribute('data-id');
      appState.activeCompetitionId = selId;
      uiState.drawRound = 1;
      uiState.resultsRound = 1;
      uiState.drawSectorFilter = 'ALL';
      markSaved();
      render();
      return;
    }
    if (action === 'delete-competition') {
      var delId = target.getAttribute('data-id');
      if (!global.confirm('Czy na pewno chcesz trwale usunąć te zawody wraz z uczestnikami, losowaniami i wynikami?')) return;
      ZOSW.Store.deleteCompetition(appState, delId);
      markSaved();
      render();
      showToast('Usunięto zawody.', 'warning');
      return;
    }

    if (!comp) return;
    ensureCompetitionStructure(comp);

    // Teams & Participants
    if (action === 'open-edit-team') {
      uiState.modal = { type: 'edit-team', id: target.getAttribute('data-id') };
      render();
      return;
    }
    if (action === 'delete-team') {
      if (!global.confirm('Usunąć tę drużynę? Jej zawodnicy zostaną przełączeni na start indywidualny.')) return;
      ZOSW.Store.deleteTeam(appState, comp.id, target.getAttribute('data-id'));
      markSaved();
      render();
      showToast('Usunięto drużynę.', 'info');
      return;
    }
    if (action === 'open-edit-participant') {
      uiState.modal = { type: 'edit-participant', id: target.getAttribute('data-id') };
      render();
      return;
    }
    if (action === 'unregister-participant') {
      ZOSW.Store.unregisterParticipant(appState, comp.id, target.getAttribute('data-id'));
      markSaved();
      render();
      showToast('Wypisano uczestnika z zawodów.', 'info');
      return;
    }
    if (action === 'restore-participant') {
      ZOSW.Store.restoreParticipant(appState, comp.id, target.getAttribute('data-id'));
      markSaved();
      render();
      showToast('Przywrócono uczestnika na listę startową.', 'success');
      return;
    }
    if (action === 'delete-participant') {
      if (!global.confirm('Trwale usunąć uczestnika z listy zawodów?')) return;
      ZOSW.Store.deleteParticipant(appState, comp.id, target.getAttribute('data-id'));
      markSaved();
      render();
      showToast('Usunięto uczestnika.', 'warning');
      return;
    }
    if (action === 'confirm-all-active') {
      var countConf = 0;
      for (var i = 0; i < comp.participants.length; i++) {
        var pt = comp.participants[i];
        if (pt.active !== false && pt.confirmed === false) {
          ZOSW.Store.updateParticipant(appState, comp.id, pt.id, { confirmed: true });
          countConf++;
        }
      }
      markSaved();
      render();
      showToast(countConf > 0 ? 'Potwierdzono obecność ' + countConf + ' zawodników.' : 'Wszyscy aktywni zawodnicy są już potwierdzeni.', 'success');
      return;
    }
    if (action === 'filter-participants') {
      uiState.participantFilter = target.getAttribute('data-filter') || 'all';
      render();
      return;
    }

    // CSV Import Modal
    if (action === 'open-csv-import') {
      uiState.modal = { type: 'csv-import', csvText: '', preview: null };
      render();
      return;
    }
    if (action === 'fill-csv-sample') {
      var sample = [
        'Imię;Nazwisko;Drużyna;Rok urodzenia;Nr legitymacji;Koło/Klub;Rezerwowy',
        'Adam;Nowak;PZW Narew I;1986;PZW-2001;Koło nr 4;Nie',
        'Piotr;Zieliński;PZW Narew I;1991;PZW-2002;Koło nr 4;Nie',
        'Marek;Wójcik;PZW Narew I;1982;PZW-2003;Koło nr 4;Nie',
        'Tomasz;Kaczmarek;;1990;PZW-2004;Koło nr 7;Nie'
      ].join('\n');
      uiState.modal.csvText = sample;
      if (ZOSW.Store && typeof ZOSW.Store.parseCsvParticipants === 'function') {
        uiState.modal.preview = ZOSW.Store.parseCsvParticipants(sample);
      }
      render();
      return;
    }
    if (action === 'preview-csv') {
      var ta = document.getElementById('csv-textarea');
      var text = ta ? ta.value : (uiState.modal.csvText || '');
      uiState.modal.csvText = text;
      if (ZOSW.Store && typeof ZOSW.Store.parseCsvParticipants === 'function') {
        uiState.modal.preview = ZOSW.Store.parseCsvParticipants(text);
      }
      render();
      return;
    }
    if (action === 'commit-csv-import') {
      var rows = uiState.modal && uiState.modal.preview && uiState.modal.preview.rows;
      if (!rows || rows.length === 0) return;
      var impRes = ZOSW.Store.importParticipants(appState, comp.id, rows);
      uiState.modal = null;
      markSaved();
      render();
      showToast('Zaimportowano ' + (impRes.addedParticipants || rows.length) + ' uczestników' + (impRes.addedTeams ? ' oraz ' + impRes.addedTeams + ' nowych drużyn.' : '.'), 'success');
      return;
    }

    // Substitutions
    if (action === 'open-substitution') {
      uiState.modal = { type: 'substitution' };
      render();
      return;
    }
    if (action === 'delete-substitution') {
      var sIdx = parseInt(target.getAttribute('data-index'), 10);
      if (!isNaN(sIdx)) {
        comp.substitutions.splice(sIdx, 1);
        markSaved();
        render();
        showToast('Usunięto zastępstwo.', 'info');
      }
      return;
    }

    // Sectors & Shoreline Map
    if (action === 'apply-uniform-pegs') {
      var uInp = document.getElementById('uniform-pegs-input');
      var val = Math.max(1, Math.min(60, parseInt(uInp && uInp.value, 10) || 8));
      var nextSectors = comp.sectors.map(function (s) {
        return { letter: s.letter, pegsCount: val, neutralZoneAfter: !!s.neutralZoneAfter };
      });
      var newTotal = nextSectors.reduce(function (acc, s) { return acc + s.pegsCount; }, 0);
      var prunedExtra = (comp.extraPrivilegedPegs || []).filter(function (p) { return p <= newTotal; });
      ZOSW.Store.setSectorsConfig(appState, comp.id, nextSectors, prunedExtra);
      markSaved();
      render();
      showToast('Ustawiono po ' + val + ' stanowisk w każdym sektorze (razem ' + newTotal + ').', 'success');
      return;
    }
    if (action === 'toggle-extra-priv') {
      var pegNum = parseInt(target.getAttribute('data-peg'), 10);
      if (isNaN(pegNum)) return;
      var extras = (comp.extraPrivilegedPegs || []).slice();
      var idx = extras.indexOf(pegNum);
      if (idx !== -1) {
        extras.splice(idx, 1);
        ZOSW.Store.setSectorsConfig(appState, comp.id, comp.sectors, extras);
        markSaved();
        render();
        showToast('Usunięto dodatkowe uprzywilejowanie stanowiska #' + pegNum + '.', 'info');
      } else {
        // Check if already privileged automatically
        var layout = ZOSW.Draw && typeof ZOSW.Draw.buildPegLayout === 'function' ? ZOSW.Draw.buildPegLayout(comp) : null;
        var pegObj = layout && layout.pegs ? layout.pegs.find(function (p) { return p.peg === pegNum; }) : null;
        if (pegObj && pegObj.isPrivileged) {
          showToast('Stanowisko #' + pegNum + ' jest już uprzywilejowane z urzędu (ZOSW IX.6).', 'warning');
          return;
        }
        extras.push(pegNum);
        extras.sort(function (a, b) { return a - b; });
        ZOSW.Store.setSectorsConfig(appState, comp.id, comp.sectors, extras);
        markSaved();
        render();
        showToast('Dodano stanowisko #' + pegNum + ' jako dodatkowe uprzywilejowane ★.', 'success');
      }
      return;
    }
    if (action === 'clear-extra-priv') {
      ZOSW.Store.setSectorsConfig(appState, comp.id, comp.sectors, []);
      markSaved();
      render();
      showToast('Wyczyszczono dodatkowe stanowiska uprzywilejowane.', 'info');
      return;
    }

    // Training Draws
    if (action === 'draw-training') {
      var day = parseInt(target.getAttribute('data-day'), 10) || 1;
      var tKey = day === 1 ? 'day1' : 'day2';
      if (comp.training && comp.training[tKey]) {
        if (!global.confirm('Losowanie treningu Dzień ' + day + ' już istnieje. Czy chcesz wylosować ponownie?')) return;
      }
      if (!ZOSW.Draw || typeof ZOSW.Draw.drawTraining !== 'function') {
        showToast('Moduł losowania (ZOSW.Draw.drawTraining) nie jest dostępny.', 'error');
        return;
      }
      var trRes = ZOSW.Draw.drawTraining(comp, day);
      if (!trRes || !trRes.ok) {
        var msg = (trRes && trRes.errors && trRes.errors.join(' ')) || 'Nie udało się rozlosować treningu.';
        showToast(msg, 'error');
        return;
      }
      comp.training[tKey] = trRes.draw;
      markSaved();
      render();
      showToast('Wylosowano trening — Dzień ' + day + '.', 'success');
      return;
    }
    if (action === 'print-training') {
      var pDay = parseInt(target.getAttribute('data-day'), 10) || 1;
      if (!ZOSW.Print || typeof ZOSW.Print.renderTrainingSheet !== 'function') return;
      safePrint('Trening Dzień ' + pDay + ' — ' + comp.name, ZOSW.Print.renderTrainingSheet(comp, pDay));
      return;
    }

    // Round Draws
    if (action === 'select-draw-round') {
      uiState.drawRound = parseInt(target.getAttribute('data-round'), 10) || 1;
      uiState.drawSectorFilter = 'ALL';
      render();
      return;
    }
    if (action === 'filter-draw-sector') {
      uiState.drawSectorFilter = target.getAttribute('data-sector') || 'ALL';
      render();
      return;
    }
    if (action === 'draw-stage-1') {
      var r1 = parseInt(target.getAttribute('data-round'), 10) || 1;
      var k1 = String(r1);
      if (comp.draws[k1] && comp.draws[k1].sectorAssignments && Object.keys(comp.draws[k1].sectorAssignments).length > 0) {
        if (!global.confirm('Sektory dla Tury ' + r1 + ' są już wylosowane. Losować ponownie? (Spowoduje to wyczyszczenie stanowisk tej tury)')) return;
      }
      var res1 = ZOSW.Draw.drawSectors(comp, r1);
      if (!res1 || !res1.ok) {
        showToast((res1 && res1.errors && res1.errors.join(' ')) || 'Błąd losowania sektorów.', 'error');
        return;
      }
      comp.draws[k1] = res1.draw;
      markSaved();
      render();
      showToast('Etap 1 zakończony: wylosowano sektory dla Tury ' + r1 + '. Przejdź do Etapu 2 (stanowiska).', 'success');
      return;
    }
    if (action === 'draw-stage-2') {
      var r2 = parseInt(target.getAttribute('data-round'), 10) || 1;
      var k2 = String(r2);
      var existingDraw = comp.draws[k2];
      if (!existingDraw || !existingDraw.sectorAssignments || Object.keys(existingDraw.sectorAssignments).length === 0) {
        showToast('Najpierw wykonaj Etap 1: Losuj sektory.', 'warning');
        return;
      }
      if (existingDraw.pegAssignments && Object.keys(existingDraw.pegAssignments).length > 0) {
        if (!global.confirm('Stanowiska dla Tury ' + r2 + ' są już wylosowane. Wylosować stanowiska ponownie?')) return;
      }
      var res2 = ZOSW.Draw.drawPegs(comp, r2, existingDraw);
      if (!res2 || !res2.ok) {
        showToast((res2 && res2.errors && res2.errors.join(' ')) || 'Błąd losowania stanowisk.', 'error');
        return;
      }
      comp.draws[k2] = res2.draw;
      markSaved();
      render();
      showToast('Etap 2 zakończony: wylosowano stanowiska dla Tury ' + r2 + ' (wszystkie reguły ZOSW spełnione).', 'success');
      return;
    }
    if (action === 'draw-full') {
      var rf = parseInt(target.getAttribute('data-round'), 10) || 1;
      var kf = String(rf);
      if (comp.draws[kf] && comp.draws[kf].pegAssignments && Object.keys(comp.draws[kf].pegAssignments).length > 0) {
        if (!global.confirm('Tura ' + rf + ' ma już pełne losowanie. Czy na pewno wylosować całą turę od nowa?')) return;
      }
      var resf = ZOSW.Draw.drawRoundFull(comp, rf);
      if (!resf || !resf.ok) {
        showToast((resf && resf.errors && resf.errors.join(' ')) || 'Nie udało się przeprowadzić pełnego losowania.', 'error');
        return;
      }
      comp.draws[kf] = resf.draw;
      markSaved();
      render();
      showToast('Zakończono dwuetapowe losowanie Tury ' + rf + '.', 'success');
      return;
    }
    if (action === 'print-draw') {
      var prd = parseInt(target.getAttribute('data-round'), 10) || 1;
      safePrint('Lista losowania — Tura ' + prd + ' — ' + comp.name, ZOSW.Print.renderDrawSheet(comp, prd));
      return;
    }
    if (action === 'print-start-cards') {
      var prs = parseInt(target.getAttribute('data-round'), 10) || 1;
      safePrint('Karty Startowe — Tura ' + prs + ' — ' + comp.name, ZOSW.Print.renderStartCards(comp, prs));
      return;
    }
    if (action === 'print-start-card-single') {
      var pr1 = parseInt(target.getAttribute('data-round'), 10) || 1;
      var pid1 = target.getAttribute('data-participant');
      safePrint('Karta Startowa — Tura ' + pr1, ZOSW.Print.renderStartCards(comp, pr1, pid1));
      return;
    }

    // Results & Protocols
    if (action === 'switch-results-subtab') {
      uiState.resultsSubtab = target.getAttribute('data-subtab') || 'weighin';
      render();
      return;
    }
    if (action === 'select-results-round') {
      uiState.resultsRound = parseInt(target.getAttribute('data-round'), 10) || 1;
      render();
      return;
    }
    if (action === 'print-protocol-round') {
      var prr = parseInt(target.getAttribute('data-round'), 10) || 1;
      safePrint('Protokół Tury ' + prr + ' — ' + comp.name, ZOSW.Print.renderResultsProtocol(comp, prr));
      return;
    }
    if (action === 'print-protocol-final') {
      safePrint('Końcowy protokół zawodów — ' + comp.name, ZOSW.Print.renderResultsProtocol(comp));
      return;
    }
  }

  /* ========================================================================
     Change & Input Handlers
     ======================================================================== */
  function handleChange(e) {
    var target = e.target;
    if (!target) return;

    // Backup JSON file input
    if (target.id === 'backup-file-input' && target.files && target.files[0]) {
      var file = target.files[0];
      var reader = new FileReader();
      reader.onload = function () {
        var res = ZOSW.Store.importBackupJson(String(reader.result || ''));
        if (!res || !res.ok) {
          showToast('Błąd wczytywania kopii JSON: ' + ((res && res.error) || 'nieprawidłowy plik'), 'error');
          return;
        }
        appState = res.state;
        uiState.drawRound = 1;
        uiState.resultsRound = 1;
        markSaved();
        render();
        showToast('Wczytano kopię zapasową JSON (' + (appState.competitions ? appState.competitions.length : 0) + ' zawodów).', 'success');
      };
      reader.readAsText(file, 'UTF-8');
      target.value = '';
      return;
    }

    // CSV file input inside modal
    if (target.id === 'csv-file-input' && target.files && target.files[0]) {
      var csvFile = target.files[0];
      var csvReader = new FileReader();
      csvReader.onload = function () {
        var text = String(csvReader.result || '');
        if (uiState.modal && uiState.modal.type === 'csv-import') {
          uiState.modal.csvText = text;
          uiState.modal.preview = ZOSW.Store.parseCsvParticipants(text);
          render();
        }
      };
      csvReader.readAsText(csvFile, 'UTF-8');
      return;
    }

    // Weigh-in checkbox / select / number change
    if (target.hasAttribute('data-weigh-field')) {
      handleWeighFieldChange(target);
      return;
    }

    var action = target.getAttribute('data-action');
    if (!action) return;

    if (action.indexOf('history-') === 0 && ZOSW.HistoryUI && typeof ZOSW.HistoryUI.handleChange === 'function') {
      if (ZOSW.HistoryUI.handleChange(action, target, getHistoryContext(getActiveComp()))) {
        return;
      }
    }

    if (action === 'switch-competition') {
      appState.activeCompetitionId = target.value;
      uiState.drawRound = 1;
      uiState.resultsRound = 1;
      uiState.drawSectorFilter = 'ALL';
      markSaved();
      render();
      return;
    }

    var comp = getActiveComp();
    if (!comp) return;
    ensureCompetitionStructure(comp);

    if (action === 'toggle-confirmed') {
      var pid = target.getAttribute('data-id');
      ZOSW.Store.updateParticipant(appState, comp.id, pid, { confirmed: !!target.checked });
      markSaved();
      render();
      return;
    }
    if (action === 'sector-count-change') {
      var newCount = Math.max(1, Math.min(12, parseInt(target.value, 10) || 3));
      var defPegs = comp.sectors.length > 0 ? comp.sectors[comp.sectors.length - 1].pegsCount : 8;
      var rebuilt = buildSectorsArray(newCount, defPegs, comp.sectors);
      var totalP = rebuilt.reduce(function (a, s) { return a + s.pegsCount; }, 0);
      var pruned = (comp.extraPrivilegedPegs || []).filter(function (p) { return p <= totalP; });
      ZOSW.Store.setSectorsConfig(appState, comp.id, rebuilt, pruned);
      markSaved();
      render();
      showToast('Zmieniono liczbę sektorów na ' + newCount + '.', 'success');
      return;
    }
    if (action === 'sector-pegs-change') {
      var idx = parseInt(target.getAttribute('data-index'), 10);
      var pegsVal = Math.max(1, Math.min(60, parseInt(target.value, 10) || 1));
      var updated = comp.sectors.map(function (s, i) {
        return { letter: s.letter, pegsCount: i === idx ? pegsVal : s.pegsCount, neutralZoneAfter: !!s.neutralZoneAfter };
      });
      var newTot = updated.reduce(function (a, s) { return a + s.pegsCount; }, 0);
      var prunedEx = (comp.extraPrivilegedPegs || []).filter(function (p) { return p <= newTot; });
      ZOSW.Store.setSectorsConfig(appState, comp.id, updated, prunedEx);
      markSaved();
      render();
      return;
    }
    if (action === 'sector-neutral-toggle') {
      var nIdx = parseInt(target.getAttribute('data-index'), 10);
      var nextSecs = comp.sectors.map(function (s, i) {
        return { letter: s.letter, pegsCount: s.pegsCount, neutralZoneAfter: i === nIdx ? !!target.checked : !!s.neutralZoneAfter };
      });
      ZOSW.Store.setSectorsConfig(appState, comp.id, nextSecs, comp.extraPrivilegedPegs || []);
      markSaved();
      render();
      return;
    }
  }

  function handleInput(e) {
    var target = e.target;
    if (!target) return;

    if (target.hasAttribute('data-weigh-field')) {
      handleWeighFieldChange(target);
      return;
    }

    var action = target.getAttribute('data-action');
    if (action && action.indexOf('history-') === 0 && ZOSW.HistoryUI && typeof ZOSW.HistoryUI.handleInput === 'function') {
      if (ZOSW.HistoryUI.handleInput(action, target, getHistoryContext(getActiveComp()))) {
        return;
      }
    }
    if (action === 'live-age-check') {
      handleLiveAgeCheck(target);
      return;
    }
    if (action === 'search-participants') {
      var caret = target.selectionStart;
      uiState.participantSearch = target.value;
      render();
      var restored = document.getElementById('participant-search-input');
      if (restored) {
        restored.focus();
        try { restored.setSelectionRange(caret, caret); } catch (err) {}
      }
      return;
    }
  }

  /* ========================================================================
     Form Submits
     ======================================================================== */
  function handleSubmit(e) {
    var form = e.target;
    if (!form || !form.hasAttribute('data-form')) return;
    e.preventDefault();

    var formType = form.getAttribute('data-form');
    var fd = new FormData(form);
    var comp = getActiveComp();

    if (formType === 'create-competition') {
      var sCount = Math.max(1, Math.min(12, parseInt(fd.get('sectorsCount'), 10) || 3));
      var pPerSec = Math.max(1, Math.min(60, parseInt(fd.get('pegsPerSector'), 10) || 8));
      var data = {
        name: String(fd.get('name') || '').trim() || 'Nowe zawody PZW',
        date: String(fd.get('date') || ''),
        endDate: String(fd.get('endDate') || fd.get('date') || ''),
        location: String(fd.get('location') || '').trim(),
        organizer: String(fd.get('organizer') || '').trim(),
        district: String(fd.get('district') || '').trim(),
        category: String(fd.get('category') || 'seniorzy'),
        roundsCount: parseInt(fd.get('roundsCount'), 10) || 2,
        sectors: buildSectorsArray(sCount, pPerSec, [])
      };
      var created = ZOSW.Store.createCompetition(appState, data);
      if (created && created.id) {
        appState.activeCompetitionId = created.id;
      }
      uiState.modal = null;
      uiState.activeTab = 'zawody';
      uiState.drawRound = 1;
      uiState.resultsRound = 1;
      markSaved();
      render();
      showToast('Utworzono zawody: ' + data.name, 'success');
      return;
    }

    if (!comp) return;
    ensureCompetitionStructure(comp);

    if (formType === 'save-comp-settings') {
      var patch = {
        name: String(fd.get('name') || '').trim() || comp.name,
        date: String(fd.get('date') || ''),
        endDate: String(fd.get('endDate') || ''),
        location: String(fd.get('location') || '').trim(),
        organizer: String(fd.get('organizer') || '').trim(),
        district: String(fd.get('district') || '').trim(),
        category: String(fd.get('category') || comp.category),
        roundsCount: parseInt(fd.get('roundsCount'), 10) || 2,
        useSubsectors: form.querySelector('[name="useSubsectors"]').checked,
        ignoreTeamPrivileged: form.querySelector('[name="ignoreTeamPrivileged"]').checked,
        avoidSameSector: form.querySelector('[name="avoidSameSector"]').checked,
        forbidSamePeg: form.querySelector('[name="forbidSamePeg"]').checked
      };
      ZOSW.Store.updateCompetition(appState, comp.id, patch);
      markSaved();
      render();
      showToast('Zapisano ustawienia zawodów.', 'success');
      return;
    }

    if (formType === 'add-team') {
      var tName = String(fd.get('name') || '').trim();
      if (!tName) return;
      ZOSW.Store.addTeam(appState, comp.id, {
        name: tName,
        club: String(fd.get('club') || '').trim(),
        captain: String(fd.get('captain') || '').trim()
      });
      markSaved();
      render();
      showToast('Dodano drużynę: ' + tName, 'success');
      return;
    }

    if (formType === 'update-team') {
      var tId = form.getAttribute('data-id');
      ZOSW.Store.updateTeam(appState, comp.id, tId, {
        name: String(fd.get('name') || '').trim(),
        club: String(fd.get('club') || '').trim(),
        captain: String(fd.get('captain') || '').trim()
      });
      uiState.modal = null;
      markSaved();
      render();
      showToast('Zaktualizowano dane drużyny.', 'success');
      return;
    }

    if (formType === 'add-participant') {
      var fn = String(fd.get('firstName') || '').trim();
      var ln = String(fd.get('lastName') || '').trim();
      if (!fn || !ln) return;
      var byRaw = String(fd.get('birthYear') || '').trim();
      var pData = {
        firstName: fn,
        lastName: ln,
        teamId: String(fd.get('teamId') || '') || null,
        birthYear: byRaw ? parseInt(byRaw, 10) : null,
        cardNumber: String(fd.get('cardNumber') || '').trim(),
        club: String(fd.get('club') || '').trim(),
        isReserve: !!form.querySelector('[name="isReserve"]').checked,
        confirmed: true,
        active: true
      };
      ZOSW.Store.addParticipant(appState, comp.id, pData);
      markSaved();
      render();
      showToast('Dodano uczestnika: ' + ln + ' ' + fn, 'success');
      var fnInput = document.getElementById('p-firstName');
      if (fnInput) fnInput.focus();
      return;
    }

    if (formType === 'update-participant') {
      var pId = form.getAttribute('data-id');
      var byEdit = String(fd.get('birthYear') || '').trim();
      ZOSW.Store.updateParticipant(appState, comp.id, pId, {
        firstName: String(fd.get('firstName') || '').trim(),
        lastName: String(fd.get('lastName') || '').trim(),
        teamId: String(fd.get('teamId') || '') || null,
        birthYear: byEdit ? parseInt(byEdit, 10) : null,
        cardNumber: String(fd.get('cardNumber') || '').trim(),
        club: String(fd.get('club') || '').trim(),
        isReserve: !!form.querySelector('[name="isReserve"]').checked
      });
      uiState.modal = null;
      markSaved();
      render();
      showToast('Zaktualizowano dane uczestnika.', 'success');
      return;
    }

    if (formType === 'add-substitution') {
      var subObj = {
        round: parseInt(fd.get('round'), 10) || 1,
        outParticipantId: String(fd.get('outParticipantId') || ''),
        inParticipantId: String(fd.get('inParticipantId') || ''),
        duringRound: String(fd.get('duringRound')) === 'true',
        note: String(fd.get('note') || '').trim()
      };
      if (!subObj.outParticipantId || !subObj.inParticipantId) return;
      comp.substitutions.push(subObj);
      uiState.modal = null;
      markSaved();
      render();
      showToast('Zarejestrowano zastępstwo zawodnika rezerwowego.', 'success');
      return;
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape' && uiState.modal) {
      uiState.modal = null;
      render();
    }
  }

  /* ========================================================================
     Init
     ======================================================================== */
  function init() {
    if (!ZOSW.Store || typeof ZOSW.Store.loadState !== 'function') {
      var root = document.getElementById('app-root');
      if (root) {
        root.innerHTML = '<div class="empty-state"><h2>Błąd uruchamiania</h2><p>Nie załadowano modułu <code>js/store.js</code>. Sprawdź kompletność plików aplikacji.</p></div>';
      }
      return;
    }

    appState = ZOSW.Store.loadState();
    render();

    var rootEl = document.getElementById('app-root');
    if (rootEl) {
      rootEl.addEventListener('click', handleClick);
      rootEl.addEventListener('change', handleChange);
      rootEl.addEventListener('input', handleInput);
      rootEl.addEventListener('submit', handleSubmit);
    }
    document.addEventListener('keydown', handleKeyDown);
  }

  ZOSW.App = {
    init: init,
    render: render,
    getState: function () { return appState; },
    getUiState: function () { return uiState; },
    showToast: showToast
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
