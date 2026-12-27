/**
 * ZOSW Część 3 (Dyscyplina spławikowa, 12.09.2026) — Silnik losowania sektorów, stanowisk i treningów.
 * Kompatybilny z file:// w Google Chrome (brak ES modules) oraz Node.js (testy jednostkowe).
 */
(function (root) {
  'use strict';

  const ZOSW = (root.ZOSW = root.ZOSW || {});

  // ---------------------------------------------------------------------------
  // Pomocnicze funkcje ogólne
  // ---------------------------------------------------------------------------

  function defaultRng() {
    return Math.random();
  }

  function getRng(options) {
    return options && typeof options.rng === 'function' ? options.rng : defaultRng;
  }

  function shuffle(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function getTeamMap(competition) {
    const map = new Map();
    const teams = (competition && Array.isArray(competition.teams)) ? competition.teams : [];
    for (let i = 0; i < teams.length; i++) {
      if (teams[i] && teams[i].id) {
        map.set(teams[i].id, teams[i]);
      }
    }
    return map;
  }

  function getParticipantMap(competition) {
    const map = new Map();
    const list = (competition && Array.isArray(competition.participants)) ? competition.participants : [];
    for (let i = 0; i < list.length; i++) {
      if (list[i] && list[i].id) {
        map.set(list[i].id, list[i]);
      }
    }
    return map;
  }

  /**
   * Zwraca zastępstwa przed rozpoczęciem danej tury (ZOSW II.20: duringRound === false).
   */
  function getPreRoundSubstitutions(competition, round) {
    const subs = (competition && Array.isArray(competition.substitutions)) ? competition.substitutions : [];
    const targetRound = Number(round);
    return subs.filter(function (s) {
      return s && Number(s.round) === targetRound && !s.duringRound && s.outParticipantId && s.inParticipantId;
    });
  }

  /**
   * Zwraca efektywne teamId zawodnika w danej turze (uwzględnia zastępstwa przed turą).
   */
  function getEffectiveTeamId(competition, participant, round) {
    if (!participant) return null;
    if (participant.teamId) return participant.teamId;
    if (round !== undefined && round !== null) {
      const subs = getPreRoundSubstitutions(competition, round);
      const pMap = getParticipantMap(competition);
      for (let i = 0; i < subs.length; i++) {
        if (subs[i].inParticipantId === participant.id) {
          const outP = pMap.get(subs[i].outParticipantId);
          if (outP && outP.teamId) return outP.teamId;
        }
      }
    }
    return null;
  }

  /**
   * Wyznacza listę uprawnionych zawodników do losowania w danej turze.
   * Aktywni, potwierdzeni, nierezerwowi — chyba że rezerwowy wchodzi przed turą (ZOSW II.20).
   */
  function getEligibleParticipants(competition, round) {
    const participants = (competition && Array.isArray(competition.participants)) ? competition.participants : [];
    const pMap = getParticipantMap(competition);
    const subs = round !== undefined && round !== null ? getPreRoundSubstitutions(competition, round) : [];

    const outIds = new Set();
    const inIds = new Set();
    for (let i = 0; i < subs.length; i++) {
      outIds.add(subs[i].outParticipantId);
      inIds.add(subs[i].inParticipantId);
    }

    const result = [];
    const seen = new Set();

    for (let i = 0; i < participants.length; i++) {
      const p = participants[i];
      if (!p || !p.id || seen.has(p.id)) continue;
      if (outIds.has(p.id)) continue;

      const isSubstitutedIn = inIds.has(p.id);
      if (isSubstitutedIn) {
        if (p.active !== false) {
          result.push(p);
          seen.add(p.id);
        }
        continue;
      }

      if (p.active !== false && p.confirmed !== false && !p.isReserve) {
        result.push(p);
        seen.add(p.id);
      }
    }

    // Jeśli w substitutions wskazano rezerwowego, który nie został jeszcze dodany
    for (let i = 0; i < subs.length; i++) {
      const inP = pMap.get(subs[i].inParticipantId);
      if (inP && !seen.has(inP.id) && inP.active !== false) {
        result.push(inP);
        seen.add(inP.id);
      }
    }

    return result;
  }

  // ---------------------------------------------------------------------------
  // 1. buildPegLayout (ZOSW V.20-21, III.8-9, IX.6)
  // ---------------------------------------------------------------------------

  function buildPegLayout(competition) {
    const rawSectors = (competition && Array.isArray(competition.sectors)) ? competition.sectors : [];
    const useSubsectors = Boolean(competition && competition.useSubsectors);
    const extraPrivSet = new Set();
    if (competition && Array.isArray(competition.extraPrivilegedPegs)) {
      for (let i = 0; i < competition.extraPrivilegedPegs.length; i++) {
        const num = parseInt(competition.extraPrivilegedPegs[i], 10);
        if (Number.isFinite(num) && num >= 1) {
          extraPrivSet.add(num);
        }
      }
    }

    const sectors = [];
    const pegs = [];
    let currentPeg = 1;

    for (let i = 0; i < rawSectors.length; i++) {
      const rs = rawSectors[i] || {};
      const letter = rs.letter ? String(rs.letter).trim() : String.fromCharCode(65 + i);
      const pegsCount = Math.max(0, parseInt(rs.pegsCount, 10) || 0);
      const neutralZoneAfter = Boolean(rs.neutralZoneAfter);

      const startPeg = pegsCount > 0 ? currentPeg : null;
      const endPeg = pegsCount > 0 ? currentPeg + pegsCount - 1 : null;
      const subsectors = [];

      let midPeg = null;
      let isOdd = false;

      if (useSubsectors && pegsCount > 0) {
        if (pegsCount === 1) {
          subsectors.push({
            id: letter + '1',
            startPeg: startPeg,
            endPeg: endPeg,
            balancingPeg: null
          });
          midPeg = endPeg;
        } else {
          isOdd = pegsCount % 2 === 1;
          // ZOSW III.8-9: jeśli nieparzysta liczba (2k+1), podsektor 1 dostaje k+1 stanowisk,
          // a ostatnie stanowisko podsektora 1 (środkowe) jest stanowiskiem wyrównawczym.
          const firstCount = Math.ceil(pegsCount / 2);
          midPeg = startPeg + firstCount - 1;
          const balancingPeg = isOdd ? midPeg : null;

          subsectors.push({
            id: letter + '1',
            startPeg: startPeg,
            endPeg: midPeg,
            balancingPeg: balancingPeg
          });
          subsectors.push({
            id: letter + '2',
            startPeg: midPeg + 1,
            endPeg: endPeg,
            balancingPeg: balancingPeg
          });
        }
      }

      sectors.push({
        letter: letter,
        pegsCount: pegsCount,
        startPeg: startPeg,
        endPeg: endPeg,
        neutralZoneAfter: neutralZoneAfter,
        subsectors: subsectors
      });

      for (let p = 0; p < pegsCount; p++) {
        const pegNum = currentPeg + p;
        let subsectorId = null;
        let isBalancing = false;
        if (useSubsectors) {
          if (pegsCount === 1) {
            subsectorId = letter + '1';
          } else {
            subsectorId = pegNum <= midPeg ? letter + '1' : letter + '2';
            isBalancing = isOdd && pegNum === midPeg;
          }
        }
        pegs.push({
          peg: pegNum,
          sector: letter,
          subsector: subsectorId,
          isBalancing: isBalancing,
          isPrivileged: false,
          privilegedReason: null
        });
      }

      currentPeg += pegsCount;
    }

    const totalPegs = pegs.length;
    const privReasons = new Map();

    function addPrivilegedReason(pegNum, reason) {
      if (pegNum === null || pegNum === undefined || pegNum < 1 || pegNum > totalPegs) return;
      if (!privReasons.has(pegNum)) {
        privReasons.set(pegNum, []);
      }
      const list = privReasons.get(pegNum);
      if (list.indexOf(reason) === -1) {
        list.push(reason);
      }
    }

    // ZOSW IX.6: pierwsze stanowisko w pierwszym niepustym sektorze i ostatnie w ostatnim niepustym sektorze
    const nonEmptySectors = sectors.filter(function (s) { return s.pegsCount > 0; });
    if (nonEmptySectors.length > 0) {
      const firstSector = nonEmptySectors[0];
      const lastSector = nonEmptySectors[nonEmptySectors.length - 1];
      addPrivilegedReason(
        firstSector.startPeg,
        'Skrajne stanowisko (pierwsze w sektorze ' + firstSector.letter + ', IX.6)'
      );
      addPrivilegedReason(
        lastSector.endPeg,
        'Skrajne stanowisko (ostatnie w sektorze ' + lastSector.letter + ', IX.6)'
      );
    }

    // ZOSW IX.6: skrajne stanowiska w sektorach rozdzielonych strefą neutralną
    for (let i = 0; i < sectors.length - 1; i++) {
      const s = sectors[i];
      if (!s.neutralZoneAfter || s.pegsCount === 0) continue;
      // Znajdź kolejny niepusty sektor
      let nextSector = null;
      for (let j = i + 1; j < sectors.length; j++) {
        if (sectors[j].pegsCount > 0) {
          nextSector = sectors[j];
          break;
        }
      }
      if (nextSector) {
        addPrivilegedReason(
          s.endPeg,
          'Skrajne przy strefie neutralnej (koniec sektora ' + s.letter + ', IX.6)'
        );
        addPrivilegedReason(
          nextSector.startPeg,
          'Skrajne przy strefie neutralnej (początek sektora ' + nextSector.letter + ', IX.6)'
        );
      }
    }

    // ZOSW IX.6: dodatkowe stanowiska uprzywilejowane wskazane przez sędziego głównego
    extraPrivSet.forEach(function (pegNum) {
      if (pegNum >= 1 && pegNum <= totalPegs) {
        addPrivilegedReason(
          pegNum,
          'Dodatkowe stanowisko uprzywilejowane (decyzja sędziego głównego, IX.6)'
        );
      }
    });

    const privilegedPegs = [];
    for (let i = 0; i < pegs.length; i++) {
      const pegObj = pegs[i];
      if (privReasons.has(pegObj.peg)) {
        pegObj.isPrivileged = true;
        pegObj.privilegedReason = privReasons.get(pegObj.peg).join('; ');
        privilegedPegs.push(pegObj.peg);
      }
    }

    return {
      sectors: sectors,
      pegs: pegs,
      totalPegs: totalPegs,
      privilegedPegs: privilegedPegs
    };
  }

  // ---------------------------------------------------------------------------
  // 2. getPreviousPrivilegedHolders & historia poprzednich tur
  // ---------------------------------------------------------------------------

  function getPreviousPrivilegedHolders(competition, beforeRound) {
    const participantIds = new Set();
    const teamIds = new Set();
    const history = [];

    const limitRound = Number(beforeRound);
    if (!competition || !competition.draws || !Number.isFinite(limitRound) || limitRound <= 1) {
      return { participantIds: participantIds, teamIds: teamIds, history: history };
    }

    const layout = buildPegLayout(competition);
    const privSet = new Set(layout.privilegedPegs);
    const pegInfoMap = new Map();
    for (let i = 0; i < layout.pegs.length; i++) {
      pegInfoMap.set(layout.pegs[i].peg, layout.pegs[i]);
    }
    const pMap = getParticipantMap(competition);

    const roundKeys = Object.keys(competition.draws)
      .map(function (k) { return Number(k); })
      .filter(function (r) { return Number.isFinite(r) && r >= 1 && r < limitRound; })
      .sort(function (a, b) { return a - b; });

    for (let idx = 0; idx < roundKeys.length; idx++) {
      const r = roundKeys[idx];
      const draw = competition.draws[String(r)];
      if (!draw || !draw.pegAssignments) continue;

      const entries = Object.keys(draw.pegAssignments);
      for (let j = 0; j < entries.length; j++) {
        const pid = entries[j];
        const pegNum = Number(draw.pegAssignments[pid]);
        if (!privSet.has(pegNum)) continue;

        participantIds.add(pid);
        const participant = pMap.get(pid);
        const teamId = getEffectiveTeamId(competition, participant, r);
        if (teamId) {
          teamIds.add(teamId);
        }
        const pegInfo = pegInfoMap.get(pegNum);
        history.push({
          round: r,
          participantId: pid,
          teamId: teamId,
          peg: pegNum,
          sector: pegInfo ? pegInfo.sector : (draw.sectorAssignments ? draw.sectorAssignments[pid] : null)
        });
      }
    }

    return {
      participantIds: participantIds,
      teamIds: teamIds,
      history: history
    };
  }

  function getPreviousPegsByParticipant(competition, beforeRound) {
    const map = new Map();
    const limitRound = Number(beforeRound);
    if (!competition || !competition.draws || !Number.isFinite(limitRound) || limitRound <= 1) {
      return map;
    }
    const roundKeys = Object.keys(competition.draws)
      .map(function (k) { return Number(k); })
      .filter(function (r) { return Number.isFinite(r) && r >= 1 && r < limitRound; });

    for (let i = 0; i < roundKeys.length; i++) {
      const r = roundKeys[i];
      const draw = competition.draws[String(r)];
      if (!draw || !draw.pegAssignments) continue;
      const pids = Object.keys(draw.pegAssignments);
      for (let j = 0; j < pids.length; j++) {
        const pid = pids[j];
        const pegNum = Number(draw.pegAssignments[pid]);
        if (!Number.isFinite(pegNum)) continue;
        if (!map.has(pid)) map.set(pid, new Set());
        map.get(pid).add(pegNum);
      }
    }
    return map;
  }

  function getPreviousRoundSectorMap(competition, beforeRound) {
    const map = new Map();
    const prevRound = Number(beforeRound) - 1;
    if (!competition || !competition.draws || prevRound < 1) return map;
    const draw = competition.draws[String(prevRound)];
    if (!draw || !draw.sectorAssignments) return map;
    const pids = Object.keys(draw.sectorAssignments);
    for (let i = 0; i < pids.length; i++) {
      map.set(pids[i], draw.sectorAssignments[pids[i]]);
    }
    return map;
  }

  // ---------------------------------------------------------------------------
  // 3. validateDrawReadiness
  // ---------------------------------------------------------------------------

  function validateDrawReadiness(competition, round) {
    const errors = [];
    const warnings = [];
    const targetRound = Number(round) || 1;
    const layout = buildPegLayout(competition);
    const eligibleParticipants = getEligibleParticipants(competition, targetRound);
    const nonEmptySectors = layout.sectors.filter(function (s) { return s.pegsCount > 0; });
    const teamMap = getTeamMap(competition);

    if (nonEmptySectors.length === 0 || layout.totalPegs === 0) {
      errors.push('Brak skonfigurowanych sektorów lub stanowisk (liczba stanowisk = 0).');
    }

    if (eligibleParticipants.length === 0) {
      errors.push('Brak uprawnionych, potwierdzonych zawodników do losowania w turze ' + targetRound + '.');
    }

    if (layout.totalPegs > 0 && eligibleParticipants.length > layout.totalPegs) {
      errors.push(
        'Liczba uprawnionych zawodników (' + eligibleParticipants.length +
        ') przekracza łączną liczbę stanowisk (' + layout.totalPegs + ').'
      );
    }

    // Sprawdzenie rozmiaru drużyn vs liczba sektorów (ZOSW III.7)
    const teamMembers = new Map();
    for (let i = 0; i < eligibleParticipants.length; i++) {
      const p = eligibleParticipants[i];
      const tid = getEffectiveTeamId(competition, p, targetRound);
      if (!tid) continue;
      if (!teamMembers.has(tid)) teamMembers.set(tid, []);
      teamMembers.get(tid).push(p);
    }

    teamMembers.forEach(function (members, tid) {
      const teamObj = teamMap.get(tid);
      const teamLabel = teamObj ? teamObj.name : tid;
      if (nonEmptySectors.length > 0 && members.length > nonEmptySectors.length) {
        errors.push(
          'Drużyna „' + teamLabel + '” ma ' + members.length +
          ' zawodników, co przekracza liczbę sektorów (' + nonEmptySectors.length +
          '). Zgodnie z ZOSW cz. 3 III.7 w każdym sektorze może startować maksymalnie 1 zawodnik z tej samej drużyny.'
        );
      } else if (nonEmptySectors.length > 0 && members.length < nonEmptySectors.length) {
        warnings.push(
          'Drużyna „' + teamLabel + '” ma niepełny skład (' + members.length + '/' +
          nonEmptySectors.length + ' sektorów) — za brakujące sektory zostaną naliczone punkty jak za nieobecność (ZOSW XII.18).'
        );
      }
    });

    // Sprawdzenie puli stanowisk nieuprzywilejowanych w turach 2+ (ZOSW IX.7-9)
    if (targetRound >= 2 && layout.totalPegs > 0) {
      const prevPriv = getPreviousPrivilegedHolders(competition, targetRound);
      const ignoreTeamPriv = Boolean(competition && competition.ignoreTeamPrivileged);
      let restrictedCount = 0;
      for (let i = 0; i < eligibleParticipants.length; i++) {
        const p = eligibleParticipants[i];
        const tid = getEffectiveTeamId(competition, p, targetRound);
        if (prevPriv.participantIds.has(p.id) || (!ignoreTeamPriv && tid && prevPriv.teamIds.has(tid))) {
          restrictedCount++;
        }
      }
      const nonPrivTotal = layout.totalPegs - layout.privilegedPegs.length;
      if (restrictedCount > nonPrivTotal) {
        errors.push(
          'Zbyt mało stanowisk nieuprzywilejowanych (' + nonPrivTotal +
          ') dla ' + restrictedCount +
          ' zawodników wyłączonych ze stanowisk uprzywilejowanych po poprzednich turach (ZOSW IX.7–9).'
        );
      }

      const prevDraw = competition && competition.draws ? competition.draws[String(targetRound - 1)] : null;
      if (!prevDraw || !prevDraw.pegAssignments || Object.keys(prevDraw.pegAssignments).length === 0) {
        warnings.push(
          'Tura ' + (targetRound - 1) +
          ' nie ma jeszcze zakończonego losowania stanowisk — historia stanowisk uprzywilejowanych i powtórek może być niepełna.'
        );
      }
    }

    // Ostrzeżenia informacyjne
    const allParticipants = (competition && Array.isArray(competition.participants)) ? competition.participants : [];
    const unconfirmedActive = allParticipants.filter(function (p) {
      return p && p.active !== false && !p.isReserve && p.confirmed === false;
    });
    if (unconfirmedActive.length > 0) {
      warnings.push(
        unconfirmedActive.length +
        ' aktywnych zawodników nie ma potwierdzonej obecności — zostaną pominięci w losowaniu.'
      );
    }

    if (layout.totalPegs > 0 && eligibleParticipants.length > 0 && eligibleParticipants.length < layout.totalPegs) {
      warnings.push(
        'Liczba stanowisk (' + layout.totalPegs + ') przewyższa liczbę startujących (' +
        eligibleParticipants.length + ') — pozostanie ' +
        (layout.totalPegs - eligibleParticipants.length) + ' wolnych stanowisk.'
      );
    }

    if (competition && competition.useSubsectors) {
      const tinySectors = nonEmptySectors.filter(function (s) { return s.pegsCount < 2; });
      if (tinySectors.length > 0) {
        warnings.push(
          'Włączono podsektory A1/A2, ale sektory [' +
          tinySectors.map(function (s) { return s.letter; }).join(', ') +
          '] mają mniej niż 2 stanowiska.'
        );
      }
    }

    return {
      ok: errors.length === 0,
      errors: errors,
      warnings: warnings,
      eligibleParticipants: eligibleParticipants,
      layout: layout
    };
  }

  // ---------------------------------------------------------------------------
  // 4. drawSectors — Etap 1 losowania (ZOSW IX.3, III.7)
  // ---------------------------------------------------------------------------

  /**
   * Wyznacza równomierne docelowe obsadzenie sektorów (diff <= 1 gdzie pozwalają pojemności).
   * Zgodnie z ZOSW III.11 ewentualna nadwyżka trafia kolejno do pierwszych sektorów (A, B, ...).
   */
  function computeTargetSectorCounts(nonEmptySectors, totalParticipants) {
    const targets = {};
    for (let i = 0; i < nonEmptySectors.length; i++) {
      targets[nonEmptySectors[i].letter] = 0;
    }
    let remaining = totalParticipants;
    while (remaining > 0) {
      let bestSector = null;
      let minVal = Infinity;
      for (let i = 0; i < nonEmptySectors.length; i++) {
        const s = nonEmptySectors[i];
        const cur = targets[s.letter];
        if (cur < s.pegsCount && cur < minVal) {
          minVal = cur;
          bestSector = s;
        }
      }
      if (!bestSector) break;
      targets[bestSector.letter]++;
      remaining--;
    }
    return targets;
  }

  /**
   * Przypisuje członków jednej drużyny do wybranych sektorów minimalizując powtórki sektora
   * (gdy avoidSameSector === true) oraz unikając sektorów bez legalnych stanowisk dla zawodnika.
   */
  function matchTeamMembersToSectors(members, chosenSectors, prevSectorMap, avoidSameSector, legalSectorSetByPid, rng) {
    const k = members.length;
    const shuffledSectors = shuffle(chosenSectors, rng);

    // Dla typowych rozmiarów drużyn (1..6) lub więcej używamy lekkiego backtrackingu z oceną
    let bestMapping = null;
    let bestCost = Infinity;
    let explored = 0;
    const MAX_EXPLORE = 5000;

    const current = new Array(k);
    const used = new Array(k).fill(false);

    function dfs(idx, cost) {
      if (explored >= MAX_EXPLORE) return;
      if (cost >= bestCost) return;
      if (idx === k) {
        bestCost = cost;
        bestMapping = current.slice();
        return;
      }
      explored++;
      const member = members[idx];
      const legalSet = legalSectorSetByPid.get(member.id);
      const prevSec = prevSectorMap.get(member.id);

      // Kolejność kandydatów: najpierw bez konfliktu, w losowej kolejności
      const candidates = [];
      for (let j = 0; j < k; j++) {
        if (used[j]) continue;
        const sec = shuffledSectors[j];
        let stepCost = 0;
        if (legalSet && !legalSet.has(sec)) stepCost += 1000;
        if (avoidSameSector && prevSec && prevSec === sec) stepCost += 1;
        candidates.push({ j: j, sec: sec, stepCost: stepCost });
      }
      candidates.sort(function (a, b) { return a.stepCost - b.stepCost; });

      for (let c = 0; c < candidates.length; c++) {
        const cand = candidates[c];
        used[cand.j] = true;
        current[idx] = cand.sec;
        dfs(idx + 1, cost + cand.stepCost);
        used[cand.j] = false;
        if (bestCost === 0) return;
      }
    }

    dfs(0, 0);

    const out = {};
    for (let i = 0; i < k; i++) {
      out[members[i].id] = bestMapping ? bestMapping[i] : shuffledSectors[i];
    }
    return out;
  }

  function drawSectors(competition, round, options) {
    const targetRound = Number(round) || 1;
    const rng = getRng(options);
    const readiness = validateDrawReadiness(competition, targetRound);

    if (!readiness.ok) {
      return {
        ok: false,
        draw: null,
        errors: readiness.errors.slice(),
        warnings: readiness.warnings.slice()
      };
    }

    const layout = readiness.layout;
    const eligible = readiness.eligibleParticipants;
    const nonEmptySectors = layout.sectors.filter(function (s) { return s.pegsCount > 0; });
    const avoidSameSector = Boolean(competition && competition.avoidSameSector);
    const forbidSamePeg = !(competition && competition.forbidSamePeg === false);
    const ignoreTeamPriv = Boolean(competition && competition.ignoreTeamPrivileged);

    const prevSectorMap = getPreviousRoundSectorMap(competition, targetRound);
    const prevPegsMap = getPreviousPegsByParticipant(competition, targetRound);
    const prevPriv = getPreviousPrivilegedHolders(competition, targetRound);
    const privSet = new Set(layout.privilegedPegs);

    // Policz liczbę nieuprzywilejowanych stanowisk w każdym sektorze oraz legalne sektory dla każdego zawodnika
    const nonPrivCapBySector = {};
    const pegsBySector = {};
    for (let i = 0; i < nonEmptySectors.length; i++) {
      const s = nonEmptySectors[i];
      pegsBySector[s.letter] = [];
      nonPrivCapBySector[s.letter] = 0;
    }
    for (let i = 0; i < layout.pegs.length; i++) {
      const pegObj = layout.pegs[i];
      if (!pegsBySector[pegObj.sector]) continue;
      pegsBySector[pegObj.sector].push(pegObj.peg);
      if (!pegObj.isPrivileged) {
        nonPrivCapBySector[pegObj.sector]++;
      }
    }

    const restrictedPids = new Set();
    const legalSectorSetByPid = new Map();
    for (let i = 0; i < eligible.length; i++) {
      const p = eligible[i];
      const tid = getEffectiveTeamId(competition, p, targetRound);
      const isRestricted =
        targetRound >= 2 &&
        (prevPriv.participantIds.has(p.id) || (!ignoreTeamPriv && tid && prevPriv.teamIds.has(tid)));
      if (isRestricted) restrictedPids.add(p.id);

      const usedPrev = prevPegsMap.get(p.id);
      const legalSecs = new Set();
      for (let j = 0; j < nonEmptySectors.length; j++) {
        const letter = nonEmptySectors[j].letter;
        const sPegs = pegsBySector[letter];
        let hasValid = false;
        for (let k = 0; k < sPegs.length; k++) {
          const pegNum = sPegs[k];
          if (isRestricted && privSet.has(pegNum)) continue;
          if (forbidSamePeg && usedPrev && usedPrev.has(pegNum)) continue;
          hasValid = true;
          break;
        }
        if (hasValid) legalSecs.add(letter);
      }
      legalSectorSetByPid.set(p.id, legalSecs);
    }

    // Podziel zawodników na drużyny i indywidualnych
    const teamGroupsMap = new Map();
    const individuals = [];
    for (let i = 0; i < eligible.length; i++) {
      const p = eligible[i];
      const tid = getEffectiveTeamId(competition, p, targetRound);
      if (tid) {
        if (!teamGroupsMap.has(tid)) teamGroupsMap.set(tid, []);
        teamGroupsMap.get(tid).push(p);
      } else {
        individuals.push(p);
      }
    }

    const targets = computeTargetSectorCounts(nonEmptySectors, eligible.length);

    function tryAssignOnce(respectNonPrivCap) {
      const remaining = Object.assign({}, targets);
      const nonPrivUsed = {};
      for (let i = 0; i < nonEmptySectors.length; i++) {
        nonPrivUsed[nonEmptySectors[i].letter] = 0;
      }

      const sectorAssignments = {};

      // Grupuj drużyny wg rozmiaru malejąco, tasując w obrębie tego samego rozmiaru
      const teamsArr = [];
      teamGroupsMap.forEach(function (members, tid) {
        teamsArr.push({ teamId: tid, members: shuffle(members, rng) });
      });
      const shuffledTeams = shuffle(teamsArr, rng);
      shuffledTeams.sort(function (a, b) { return b.members.length - a.members.length; });

      for (let t = 0; t < shuffledTeams.length; t++) {
        const team = shuffledTeams[t];
        const teamSize = team.members.length;
        const teamIsRestricted = team.members.some(function (m) { return restrictedPids.has(m.id); });

        // Wybierz teamSize różnych sektorów z największą pozostałą pojemnością (twierdzenie Gale'a-Rysera)
        const availSectors = nonEmptySectors
          .map(function (s) { return s.letter; })
          .filter(function (letter) {
            if (remaining[letter] <= 0) return false;
            if (respectNonPrivCap && teamIsRestricted && nonPrivUsed[letter] >= nonPrivCapBySector[letter]) {
              return false;
            }
            return true;
          });

        if (availSectors.length < teamSize) {
          return null;
        }

        // Losowe rozstrzyganie remisów przy sortowaniu po pozostałej liczbie miejsc malejąco
        const scoredSectors = shuffle(availSectors, rng).sort(function (a, b) {
          const diff = remaining[b] - remaining[a];
          if (diff !== 0) return diff;
          if (teamIsRestricted) {
            const npA = nonPrivCapBySector[a] - nonPrivUsed[a];
            const npB = nonPrivCapBySector[b] - nonPrivUsed[b];
            return npB - npA;
          }
          return 0;
        });

        const chosen = scoredSectors.slice(0, teamSize);
        const memberMap = matchTeamMembersToSectors(
          team.members,
          chosen,
          prevSectorMap,
          avoidSameSector,
          legalSectorSetByPid,
          rng
        );

        for (let m = 0; m < team.members.length; m++) {
          const member = team.members[m];
          const sec = memberMap[member.id];
          sectorAssignments[member.id] = sec;
          remaining[sec]--;
          if (restrictedPids.has(member.id)) {
            nonPrivUsed[sec]++;
          }
        }
      }

      // Przypisz zawodników indywidualnych (najpierw z ograniczeniem uprzywilejowania)
      const shuffledInd = shuffle(individuals, rng);
      shuffledInd.sort(function (a, b) {
        const ra = restrictedPids.has(a.id) ? 1 : 0;
        const rb = restrictedPids.has(b.id) ? 1 : 0;
        return rb - ra;
      });

      for (let i = 0; i < shuffledInd.length; i++) {
        const p = shuffledInd[i];
        const isRestr = restrictedPids.has(p.id);
        const prevSec = prevSectorMap.get(p.id);
        const legalSet = legalSectorSetByPid.get(p.id);

        const candidates = nonEmptySectors
          .map(function (s) { return s.letter; })
          .filter(function (letter) {
            if (remaining[letter] <= 0) return false;
            if (respectNonPrivCap && isRestr && nonPrivUsed[letter] >= nonPrivCapBySector[letter]) {
              return false;
            }
            return true;
          });

        if (candidates.length === 0) return null;

        const ranked = shuffle(candidates, rng).sort(function (a, b) {
          const legA = legalSet && legalSet.has(a) ? 0 : 1;
          const legB = legalSet && legalSet.has(b) ? 0 : 1;
          if (legA !== legB) return legA - legB;

          if (avoidSameSector && prevSec) {
            const repA = a === prevSec ? 1 : 0;
            const repB = b === prevSec ? 1 : 0;
            if (repA !== repB) return repA - repB;
          }

          if (isRestr) {
            const npA = nonPrivCapBySector[a] - nonPrivUsed[a];
            const npB = nonPrivCapBySector[b] - nonPrivUsed[b];
            if (npA !== npB) return npB - npA;
          }

          return remaining[b] - remaining[a];
        });

        const sec = ranked[0];
        sectorAssignments[p.id] = sec;
        remaining[sec]--;
        if (isRestr) {
          nonPrivUsed[sec]++;
        }
      }

      return sectorAssignments;
    }

    let sectorAssignments = null;
    for (let attempt = 0; attempt < 25 && !sectorAssignments; attempt++) {
      sectorAssignments = tryAssignOnce(true);
    }
    if (!sectorAssignments) {
      // Fallback: spróbuj bez sztywnego limitu targetów (ale wciąż w granicach pegsCount i III.7)
      sectorAssignments = tryAssignOnce(false);
    }

    if (!sectorAssignments) {
      return {
        ok: false,
        draw: null,
        errors: [
          'Nie udało się wyznaczyć poprawnego podziału na sektory przy obecnych pojemnościach sektorów i składach drużyn.'
        ],
        warnings: readiness.warnings.slice()
      };
    }

    // Weryfikacja zgodności Etapu 1
    const countsBySector = {};
    for (let i = 0; i < nonEmptySectors.length; i++) {
      countsBySector[nonEmptySectors[i].letter] = 0;
    }
    const teamSectorsCheck = new Map();
    let teamRuleOk = true;
    let repeatedSectorCount = 0;

    for (let i = 0; i < eligible.length; i++) {
      const p = eligible[i];
      const sec = sectorAssignments[p.id];
      countsBySector[sec] = (countsBySector[sec] || 0) + 1;
      const tid = getEffectiveTeamId(competition, p, targetRound);
      if (tid) {
        if (!teamSectorsCheck.has(tid)) teamSectorsCheck.set(tid, new Set());
        if (teamSectorsCheck.get(tid).has(sec)) {
          teamRuleOk = false;
        }
        teamSectorsCheck.get(tid).add(sec);
      }
      if (prevSectorMap.get(p.id) === sec) {
        repeatedSectorCount++;
      }
    }

    const sectorSummary = nonEmptySectors
      .map(function (s) { return s.letter + ': ' + (countsBySector[s.letter] || 0) + '/' + s.pegsCount; })
      .join(', ');

    const compliance = [
      {
        rule: 'ZOSW IX.3',
        ok: true,
        detail: 'Etap 1 ukończony: wylosowano sektory przed losowaniem stanowisk.'
      },
      {
        rule: 'ZOSW III.7',
        ok: teamRuleOk,
        detail: teamRuleOk
          ? 'Maksymalnie 1 zawodnik z każdej drużyny w jednym sektorze.'
          : 'Błąd: wykryto więcej niż 1 zawodnika tej samej drużyny w jednym sektorze.'
      },
      {
        rule: 'Obsadzenie sektorów',
        ok: true,
        detail: 'Rozkład zawodników w sektorach: ' + sectorSummary + '.'
      }
    ];

    if (targetRound >= 2 && avoidSameSector) {
      compliance.push({
        rule: 'ZOSW IX.2 (opcja unikania sektora)',
        ok: repeatedSectorCount === 0,
        detail: repeatedSectorCount === 0
          ? 'Żaden zawodnik nie powtórzył sektora z poprzedniej tury.'
          : 'Nie udało się uniknąć powtórki sektora u ' + repeatedSectorCount + ' zawodników (dopuszczalne wg ZOSW IX.2).'
      });
    }

    const draw = {
      round: targetRound,
      stage: 'sectors',
      timestamp: new Date().toISOString(),
      sectorAssignments: sectorAssignments,
      pegAssignments: {},
      drawOrder: [],
      privilegedPegsUsed: [],
      compliance: compliance,
      warnings: readiness.warnings.slice()
    };

    return {
      ok: true,
      draw: draw,
      errors: [],
      warnings: readiness.warnings.slice()
    };
  }

  // ---------------------------------------------------------------------------
  // 5. drawPegs — Etap 2 losowania (ZOSW IX.3, IX.6-10 + brak powtórki stanowiska)
  // ---------------------------------------------------------------------------

  function drawPegs(competition, round, existingSectorDraw, options) {
    const targetRound = Number(round) || 1;
    const rng = getRng(options);
    const errors = [];
    const warnings = [];

    if (!existingSectorDraw || !existingSectorDraw.sectorAssignments || Object.keys(existingSectorDraw.sectorAssignments).length === 0) {
      return {
        ok: false,
        draw: null,
        errors: ['Brak wyników Etapu 1 (losowania sektorów). Zgodnie z ZOSW IX.3 losowanie sektorów musi poprzedzać losowanie stanowisk.'],
        warnings: warnings
      };
    }

    const layout = buildPegLayout(competition);
    const pMap = getParticipantMap(competition);
    const privSet = new Set(layout.privilegedPegs);
    const pegInfoMap = new Map();
    const pegsBySector = {};

    for (let i = 0; i < layout.sectors.length; i++) {
      pegsBySector[layout.sectors[i].letter] = [];
    }
    for (let i = 0; i < layout.pegs.length; i++) {
      const pegObj = layout.pegs[i];
      pegInfoMap.set(pegObj.peg, pegObj);
      if (pegsBySector[pegObj.sector]) {
        pegsBySector[pegObj.sector].push(pegObj.peg);
      }
    }

    const sectorAssignments = Object.assign({}, existingSectorDraw.sectorAssignments);
    const pids = Object.keys(sectorAssignments);

    // Weryfikacja zgodności przydziałów sektorowych z pojemnościami
    const assignedCountBySector = {};
    for (let i = 0; i < pids.length; i++) {
      const pid = pids[i];
      const sec = sectorAssignments[pid];
      if (!pegsBySector[sec] || pegsBySector[sec].length === 0) {
        errors.push('Zawodnik ' + pid + ' przypisany do nieistniejącego lub pustego sektora „' + sec + '”.');
        continue;
      }
      assignedCountBySector[sec] = (assignedCountBySector[sec] || 0) + 1;
    }

    Object.keys(assignedCountBySector).forEach(function (sec) {
      if (assignedCountBySector[sec] > pegsBySector[sec].length) {
        errors.push(
          'W sektorze ' + sec + ' przypisano ' + assignedCountBySector[sec] +
          ' zawodników, ale sektor ma tylko ' + pegsBySector[sec].length + ' stanowisk.'
        );
      }
    });

    if (errors.length > 0) {
      return { ok: false, draw: null, errors: errors, warnings: warnings };
    }

    const ignoreTeamPriv = Boolean(competition && competition.ignoreTeamPrivileged);
    const forbidSamePeg = !(competition && competition.forbidSamePeg === false);
    const prevPriv = getPreviousPrivilegedHolders(competition, targetRound);
    const prevPegsMap = getPreviousPegsByParticipant(competition, targetRound);

    // Przygotuj zmienne dla solvera z domenami
    const vars = [];
    const sectorRestrictedCounts = {};
    for (let i = 0; i < pids.length; i++) {
      const pid = pids[i];
      const sec = sectorAssignments[pid];
      const participant = pMap.get(pid) || { id: pid };
      const teamId = getEffectiveTeamId(competition, participant, targetRound);

      const hadIndividualPriv = targetRound >= 2 && prevPriv.participantIds.has(pid);
      const hadTeamPriv = targetRound >= 2 && !ignoreTeamPriv && Boolean(teamId && prevPriv.teamIds.has(teamId));
      const priorPrivRestricted = hadIndividualPriv || hadTeamPriv;

      const prevPegs = prevPegsMap.get(pid);
      const sectorPegs = pegsBySector[sec];
      const domain = [];

      for (let j = 0; j < sectorPegs.length; j++) {
        const pegNum = sectorPegs[j];
        if (priorPrivRestricted && privSet.has(pegNum)) continue;
        if (forbidSamePeg && prevPegs && prevPegs.has(pegNum)) continue;
        domain.push(pegNum);
      }

      if (priorPrivRestricted) {
        sectorRestrictedCounts[sec] = (sectorRestrictedCounts[sec] || 0) + 1;
      }

      if (domain.length === 0) {
        const nameLabel = participant.firstName
          ? (participant.firstName + ' ' + participant.lastName)
          : pid;
        errors.push(
          'Brak dostępnych legalnych stanowisk w sektorze ' + sec + ' dla zawodnika ' + nameLabel +
          ' (wykluczenia: stanowiska uprzywilejowane z poprzednich tur i/lub zakaz powtórki stanowiska).'
        );
      }

      vars.push({
        pid: pid,
        sector: sec,
        teamId: teamId,
        hadIndividualPriv: hadIndividualPriv,
        hadTeamPriv: hadTeamPriv,
        priorPrivRestricted: priorPrivRestricted,
        domain: domain
      });
    }

    // Szybkie sprawdzenie pojemności stanowisk nieuprzywilejowanych per sektor
    Object.keys(sectorRestrictedCounts).forEach(function (sec) {
      const nonPrivInSec = pegsBySector[sec].filter(function (p) { return !privSet.has(p); }).length;
      if (sectorRestrictedCounts[sec] > nonPrivInSec) {
        errors.push(
          'W sektorze ' + sec + ' jest ' + sectorRestrictedCounts[sec] +
          ' zawodników wyłączonych ze stanowisk uprzywilejowanych (ZOSW IX.7–9), ale tylko ' +
          nonPrivInSec + ' stanowisk nieuprzywilejowanych.'
        );
      }
    });

    if (errors.length > 0) {
      return { ok: false, draw: null, errors: errors, warnings: warnings };
    }

    // Wspólny solver backtracking z MRV (obsługuje więzy międzysektorowe drużyn!)
    function solveWithBacktracking(maxNodes) {
      const n = vars.length;
      const assigned = new Array(n).fill(false);
      const assignment = {};
      const usedPegs = new Set();
      const teamUsedPrivThisRound = new Set();

      // Policz dla każdego sektora liczbę pozostałych nieuprzywilejowanych stanowisk
      const remNonPrivInSector = {};
      for (let i = 0; i < layout.sectors.length; i++) {
        const sec = layout.sectors[i].letter;
        remNonPrivInSector[sec] = (pegsBySector[sec] || []).filter(function (p) { return !privSet.has(p); }).length;
      }

      let nodes = 0;
      let aborted = false;

      function getLegalValues(v) {
        const teamBlockedFromPriv = !ignoreTeamPriv && Boolean(v.teamId && teamUsedPrivThisRound.has(v.teamId));
        const res = [];
        for (let i = 0; i < v.domain.length; i++) {
          const pegNum = v.domain[i];
          if (usedPegs.has(pegNum)) continue;
          if (teamBlockedFromPriv && privSet.has(pegNum)) continue;
          res.push(pegNum);
        }
        return res;
      }

      function backtrack(assignedCount) {
        if (assignedCount === n) return true;
        nodes++;
        if (nodes > maxNodes) {
          aborted = true;
          return false;
        }

        // Wybierz zmienną wg MRV (najmniejsza liczba legalnych stanowisk), z preferencją dla priorytetowych
        let bestIdx = -1;
        let bestVals = null;
        let bestScore = Infinity;

        // Szybki test wykonalności: ilu nieprzypisanych w każdym sektorze nie może dostać uprzywilejowanego
        const needNonPrivBySec = {};

        for (let i = 0; i < n; i++) {
          if (assigned[i]) continue;
          const v = vars[i];
          const vals = getLegalValues(v);
          if (vals.length === 0) return false;

          const cantTakePriv = v.priorPrivRestricted ||
            (!ignoreTeamPriv && Boolean(v.teamId && teamUsedPrivThisRound.has(v.teamId)));
          if (cantTakePriv) {
            needNonPrivBySec[v.sector] = (needNonPrivBySec[v.sector] || 0) + 1;
            if (needNonPrivBySec[v.sector] > remNonPrivInSector[v.sector]) {
              return false;
            }
          }

          // MRV + preferuj priorytetowych na remisach + drobny losowy szum dla różnorodności
          const score = vals.length * 100 - (v.priorPrivRestricted ? 10 : 0) + rng();
          if (score < bestScore) {
            bestScore = score;
            bestIdx = i;
            bestVals = vals;
          }
        }

        const v = vars[bestIdx];
        const orderedVals = shuffle(bestVals, rng);

        assigned[bestIdx] = true;
        for (let k = 0; k < orderedVals.length; k++) {
          const pegNum = orderedVals[k];
          const isPriv = privSet.has(pegNum);

          assignment[v.pid] = pegNum;
          usedPegs.add(pegNum);
          if (!isPriv) remNonPrivInSector[v.sector]--;
          let addedTeamPriv = false;
          if (isPriv && !ignoreTeamPriv && v.teamId) {
            teamUsedPrivThisRound.add(v.teamId);
            addedTeamPriv = true;
          }

          if (backtrack(assignedCount + 1)) {
            return true;
          }

          delete assignment[v.pid];
          usedPegs.delete(pegNum);
          if (!isPriv) remNonPrivInSector[v.sector]++;
          if (addedTeamPriv) {
            teamUsedPrivThisRound.delete(v.teamId);
          }
          if (aborted) break;
        }
        assigned[bestIdx] = false;
        return false;
      }

      if (backtrack(0)) {
        return assignment;
      }
      return null;
    }

    let pegAssignments = null;
    for (let restart = 0; restart < 5 && !pegAssignments; restart++) {
      pegAssignments = solveWithBacktracking(30000);
    }

    if (!pegAssignments) {
      return {
        ok: false,
        draw: null,
        errors: [
          'Nie można wyznaczyć bezkolizyjnego losowania stanowisk dla tego podziału sektorowego ' +
          '(zbyt ciasne ograniczenia stanowisk uprzywilejowanych ZOSW IX.7 lub zakazu powtórki stanowiska). ' +
          'Spróbuj powtórzyć losowanie od Etapu 1 (sektory) lub sprawdź konfigurację sektorów.'
        ],
        warnings: warnings
      };
    }

    // Zbuduj kolejność losowania zgodnie z ZOSW IX.8-9:
    // W turach 2+ zawodnicy/drużyny z uprzywilejowanym stanowiskiem w poprzednich turach
    // losują jako pierwsi ze stanowisk nieuprzywilejowanych!
    const sectorOrderMap = {};
    for (let i = 0; i < layout.sectors.length; i++) {
      sectorOrderMap[layout.sectors[i].letter] = i;
    }

    const group1 = shuffle(
      vars.filter(function (v) { return v.priorPrivRestricted; }),
      rng
    ).sort(function (a, b) {
      return (sectorOrderMap[a.sector] || 0) - (sectorOrderMap[b.sector] || 0);
    });

    const group2 = shuffle(
      vars.filter(function (v) { return !v.priorPrivRestricted; }),
      rng
    ).sort(function (a, b) {
      return (sectorOrderMap[a.sector] || 0) - (sectorOrderMap[b.sector] || 0);
    });

    const orderedVars = group1.concat(group2);
    const drawOrder = orderedVars.map(function (v, idx) {
      const pegNum = pegAssignments[v.pid];
      const isPriv = privSet.has(pegNum);
      let reason = 'Standardowe losowanie';
      if (v.priorPrivRestricted) {
        if (v.hadIndividualPriv && v.hadTeamPriv) {
          reason = 'Pierwszeństwo (ZOSW IX.8–9): zawodnik i drużyna mieli stanowisko uprzywilejowane w poprzedniej turze';
        } else if (v.hadIndividualPriv) {
          reason = 'Pierwszeństwo (ZOSW IX.8–9): zawodnik miał stanowisko uprzywilejowane w poprzedniej turze';
        } else {
          reason = 'Pierwszeństwo (ZOSW IX.8–9): drużyna miała stanowisko uprzywilejowane w poprzedniej turze';
        }
      }
      return {
        order: idx + 1,
        participantId: v.pid,
        teamId: v.teamId,
        sector: v.sector,
        peg: pegNum,
        priorityGroup: v.priorPrivRestricted ? 'prior_privileged' : 'standard',
        isPriority: v.priorPrivRestricted,
        isPrivileged: isPriv,
        reason: reason
      };
    });

    // Zestawienie wylosowanych stanowisk uprzywilejowanych
    const privilegedPegsUsed = [];
    for (let i = 0; i < vars.length; i++) {
      const v = vars[i];
      const pegNum = pegAssignments[v.pid];
      if (privSet.has(pegNum)) {
        const pegInfo = pegInfoMap.get(pegNum);
        privilegedPegsUsed.push({
          peg: pegNum,
          sector: v.sector,
          participantId: v.pid,
          teamId: v.teamId,
          reason: pegInfo ? pegInfo.privilegedReason : 'Stanowisko uprzywilejowane (IX.6)'
        });
      }
    }
    privilegedPegsUsed.sort(function (a, b) { return a.peg - b.peg; });

    // Niezależna weryfikacja wszystkich reguł ZOSW na gotowym losowaniu
    const compliance = [];

    compliance.push({
      rule: 'ZOSW IX.3',
      ok: true,
      detail: 'Dwuetapowe losowanie ukończone: najpierw sektory, następnie stanowiska.'
    });

    // Weryfikacja III.7
    let iii7Ok = true;
    const secTeamCheck = new Map();
    for (let i = 0; i < vars.length; i++) {
      const v = vars[i];
      if (!v.teamId) continue;
      const key = v.teamId + '::' + v.sector;
      if (secTeamCheck.has(key)) iii7Ok = false;
      secTeamCheck.set(key, true);
    }
    compliance.push({
      rule: 'ZOSW III.7',
      ok: iii7Ok,
      detail: iii7Ok
        ? 'Maksymalnie 1 zawodnik z każdej drużyny w jednym sektorze.'
        : 'Naruszenie III.7: więcej niż 1 zawodnik z drużyny w tym samym sektorze.'
    });

    compliance.push({
      rule: 'ZOSW IX.6',
      ok: true,
      detail: layout.privilegedPegs.length > 0
        ? 'Stanowiska uprzywilejowane: ' + layout.privilegedPegs.join(', ') + ' (obsadzonych: ' + privilegedPegsUsed.length + ').'
        : 'Brak zdefiniowanych stanowisk uprzywilejowanych.'
    });

    // Weryfikacja IX.7 (indywidualne + drużynowe)
    let ix7Ok = true;
    const thisRoundPrivTeams = new Set();
    for (let i = 0; i < privilegedPegsUsed.length; i++) {
      const item = privilegedPegsUsed[i];
      if (targetRound >= 2 && prevPriv.participantIds.has(item.participantId)) {
        ix7Ok = false;
      }
      if (!ignoreTeamPriv && item.teamId) {
        if (targetRound >= 2 && prevPriv.teamIds.has(item.teamId)) ix7Ok = false;
        if (thisRoundPrivTeams.has(item.teamId)) ix7Ok = false;
        thisRoundPrivTeams.add(item.teamId);
      }
    }
    compliance.push({
      rule: 'ZOSW IX.7',
      ok: ix7Ok,
      detail: ignoreTeamPriv
        ? 'Żaden zawodnik indywidualny nie wylosował stanowiska uprzywilejowanego więcej niż raz (tryb IX.10: ograniczenie drużynowe wyłączone).'
        : 'Żaden zawodnik ani żadna drużyna nie wylosowała stanowiska uprzywilejowanego więcej niż raz we wszystkich turach.'
    });

    if (targetRound >= 2) {
      // Sprawdź kolejność IX.8-9
      let seenStandard = false;
      let orderOk = true;
      for (let i = 0; i < drawOrder.length; i++) {
        if (!drawOrder[i].isPriority) {
          seenStandard = true;
        } else if (seenStandard || drawOrder[i].isPrivileged) {
          orderOk = false;
        }
      }
      compliance.push({
        rule: 'ZOSW IX.8–9',
        ok: orderOk,
        detail: group1.length > 0
          ? 'Kolejność losowania zachowana: ' + group1.length + ' uprawnionych z poprzednich tur losowało jako pierwsi ze stanowisk nieuprzywilejowanych.'
          : 'Brak zawodników/drużyn z uprzywilejowanych stanowisk w poprzednich turach.'
      });
    }

    if (ignoreTeamPriv) {
      compliance.push({
        rule: 'ZOSW IX.10',
        ok: true,
        detail: 'Aktywny tryb kwalifikacji GPP: losowanie bez uwzględniania ograniczenia stanowisk uprzywilejowanych dla drużyn.'
      });
    }

    if (forbidSamePeg && targetRound >= 2) {
      let noRepeatOk = true;
      for (let i = 0; i < vars.length; i++) {
        const v = vars[i];
        const prevPegs = prevPegsMap.get(v.pid);
        if (prevPegs && prevPegs.has(pegAssignments[v.pid])) {
          noRepeatOk = false;
        }
      }
      compliance.push({
        rule: 'Zakaz powtórki stanowiska',
        ok: noRepeatOk,
        detail: noRepeatOk
          ? 'Żaden zawodnik nie otrzymał stanowiska zajmowanego w poprzednich turach.'
          : 'Błąd: wykryto powtórkę numeru stanowiska.'
      });
    }

    const combinedWarnings = (existingSectorDraw.warnings ? existingSectorDraw.warnings.slice() : []).concat(warnings);

    const draw = {
      round: targetRound,
      stage: 'complete',
      timestamp: new Date().toISOString(),
      sectorAssignments: sectorAssignments,
      pegAssignments: pegAssignments,
      drawOrder: drawOrder,
      privilegedPegsUsed: privilegedPegsUsed,
      compliance: compliance,
      warnings: combinedWarnings
    };

    return {
      ok: true,
      draw: draw,
      errors: [],
      warnings: combinedWarnings
    };
  }

  // ---------------------------------------------------------------------------
  // 6. drawRoundFull — Etap 1 + Etap 2 z automatycznym ponawianiem
  // ---------------------------------------------------------------------------

  function drawRoundFull(competition, round, options) {
    const targetRound = Number(round) || 1;
    const maxAttempts = (options && Number(options.maxAttempts)) || 50;

    const readiness = validateDrawReadiness(competition, targetRound);
    if (!readiness.ok) {
      return {
        ok: false,
        draw: null,
        errors: readiness.errors.slice(),
        warnings: readiness.warnings.slice()
      };
    }

    let lastErrors = [];
    let lastWarnings = readiness.warnings.slice();

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const stage1 = drawSectors(competition, targetRound, options);
      if (!stage1.ok) {
        lastErrors = stage1.errors;
        lastWarnings = stage1.warnings;
        continue;
      }
      const stage2 = drawPegs(competition, targetRound, stage1.draw, options);
      if (stage2.ok) {
        return stage2;
      }
      lastErrors = stage2.errors;
      lastWarnings = stage2.warnings;
    }

    return {
      ok: false,
      draw: null,
      errors: lastErrors.length > 0
        ? lastErrors
        : ['Nie udało się wylosować bezkolizyjnej tury po ' + maxAttempts + ' próbach.'],
      warnings: lastWarnings
    };
  }

  // ---------------------------------------------------------------------------
  // 7. drawTraining — Losowanie treningów Dzień 1 / Dzień 2 (ZOSW VIII.7-13)
  // ---------------------------------------------------------------------------

  function splitSectorHalves(sector) {
    const n = sector.pegsCount;
    const half1 = [];
    const half2 = [];
    let middle = null;

    if (n <= 0) {
      return { half1: half1, middle: middle, half2: half2 };
    }
    if (n === 1) {
      middle = sector.startPeg;
      return { half1: half1, middle: middle, half2: half2 };
    }

    const halfSize = Math.floor(n / 2);
    for (let i = 0; i < halfSize; i++) {
      half1.push(sector.startPeg + i);
    }
    if (n % 2 === 1) {
      middle = sector.startPeg + halfSize;
      for (let i = halfSize + 1; i < n; i++) {
        half2.push(sector.startPeg + i);
      }
    } else {
      for (let i = halfSize; i < n; i++) {
        half2.push(sector.startPeg + i);
      }
    }

    return { half1: half1, middle: middle, half2: half2 };
  }

  function drawTrainingWomen(competition, day, layout, eligible, rng) {
    const warnings = [];
    const nonEmptySectors = layout.sectors.filter(function (s) { return s.pegsCount > 0; });
    const day1 = competition && competition.training ? competition.training.day1 : null;

    const sectorAssignments = {};
    const pegAssignments = {};
    const halfAssignments = {};

    // Podziel połówki wszystkich sektorów
    const sectorSplits = {};
    for (let i = 0; i < nonEmptySectors.length; i++) {
      sectorSplits[nonEmptySectors[i].letter] = splitSectorHalves(nonEmptySectors[i]);
    }

    if (day === 1 || !day1 || !day1.pegAssignments || Object.keys(day1.pegAssignments).length === 0) {
      if (day === 2) {
        warnings.push('Brak zapisanego Treningu Dzień 1 — nie można zweryfikować zmiany połówki sektora (ZOSW VIII.10).');
      }

      // Przypisz zawodniczki równomiernie do sektorów i równo między half1 / half2 (z middle gdy nieparzyste)
      const targets = computeTargetSectorCounts(nonEmptySectors, eligible.length);
      const shuffled = shuffle(eligible, rng);
      let cursor = 0;

      for (let i = 0; i < nonEmptySectors.length; i++) {
        const s = nonEmptySectors[i];
        const count = targets[s.letter] || 0;
        const group = shuffled.slice(cursor, cursor + count);
        cursor += count;

        const split = sectorSplits[s.letter];
        const h1 = shuffle(split.half1, rng);
        const h2 = shuffle(split.half2, rng);

        // Rozdziel równo między half1 i half2; middle użyj tylko gdy count jest nieparzyste i middle istnieje
        // lub gdy half1+half2 nie wystarczą
        const needMiddle = split.middle !== null && (count % 2 === 1 || count > h1.length + h2.length);
        const halfCount = count - (needMiddle ? 1 : 0);
        const takeH1 = Math.min(h1.length, Math.ceil(halfCount / 2));
        const takeH2 = Math.min(h2.length, halfCount - takeH1);
        const extraH1 = halfCount - takeH1 - takeH2;

        const picks = [];
        for (let a = 0; a < takeH1 + extraH1; a++) picks.push({ peg: h1[a], half: 'half1' });
        if (needMiddle) picks.push({ peg: split.middle, half: 'middle' });
        for (let b = 0; b < takeH2; b++) picks.push({ peg: h2[b], half: 'half2' });

        const shuffledPicks = shuffle(picks, rng);
        for (let j = 0; j < group.length; j++) {
          const p = group[j];
          sectorAssignments[p.id] = s.letter;
          pegAssignments[p.id] = shuffledPicks[j].peg;
          halfAssignments[p.id] = shuffledPicks[j].half;
        }
      }

      const compliance = [
        {
          rule: 'ZOSW VIII.10',
          ok: true,
          detail: 'Trening Dzień ' + day + ' (kobiety): rozlosowano stanowiska w połówkach/podsektorach.'
        }
      ];

      return {
        ok: true,
        draw: {
          day: day,
          type: day === 1 ? 'optional' : 'mandatory',
          label: day === 1 ? 'Trening Dzień 1 (nieobowiązkowy)' : 'Trening Dzień 2 (obowiązkowy)',
          timestamp: new Date().toISOString(),
          sectorAssignments: sectorAssignments,
          pegAssignments: pegAssignments,
          halfAssignments: halfAssignments,
          teamSectors: {},
          compliance: compliance,
          warnings: warnings
        },
        errors: [],
        warnings: warnings
      };
    }

    // Dzień 2 (kobiety) z istniejącym Dniem 1: każda przechodzi do przeciwnej połówki/podsektora,
    // a środkowe stanowisko (przy nieparzystej liczbie) nie może się powtórzyć (ZOSW VIII.10).
    const bySector = {};
    for (let i = 0; i < nonEmptySectors.length; i++) {
      bySector[nonEmptySectors[i].letter] = [];
    }

    const unassignedNew = [];
    for (let i = 0; i < eligible.length; i++) {
      const p = eligible[i];
      const prevSec = day1.sectorAssignments ? day1.sectorAssignments[p.id] : null;
      if (prevSec && bySector[prevSec]) {
        bySector[prevSec].push(p);
      } else {
        unassignedNew.push(p);
      }
    }

    // Dopisz ewentualnych nowych zawodników tam, gdzie jest wolne miejsce
    for (let i = 0; i < unassignedNew.length; i++) {
      let bestSec = null;
      let bestFree = -1;
      for (let j = 0; j < nonEmptySectors.length; j++) {
        const s = nonEmptySectors[j];
        const free = s.pegsCount - bySector[s.letter].length;
        if (free > bestFree) {
          bestFree = free;
          bestSec = s.letter;
        }
      }
      if (bestSec) bySector[bestSec].push(unassignedNew[i]);
    }

    let oppositeHalfOk = true;
    let middleNoRepeatOk = true;

    for (let i = 0; i < nonEmptySectors.length; i++) {
      const s = nonEmptySectors[i];
      const split = sectorSplits[s.letter];
      const group = bySector[s.letter];
      if (group.length === 0) continue;

      const fromH1 = [];
      const fromH2 = [];
      const fromMid = [];
      const fromNone = [];

      for (let j = 0; j < group.length; j++) {
        const p = group[j];
        const prevPeg = day1.pegAssignments ? Number(day1.pegAssignments[p.id]) : null;
        let prevHalf = day1.halfAssignments ? day1.halfAssignments[p.id] : null;
        if (!prevHalf && prevPeg) {
          if (split.half1.indexOf(prevPeg) !== -1) prevHalf = 'half1';
          else if (split.half2.indexOf(prevPeg) !== -1) prevHalf = 'half2';
          else if (split.middle === prevPeg) prevHalf = 'middle';
        }
        if (prevHalf === 'half1') fromH1.push(p);
        else if (prevHalf === 'half2') fromH2.push(p);
        else if (prevHalf === 'middle') fromMid.push(p);
        else fromNone.push(p);
      }

      const poolH1 = shuffle(split.half1, rng);
      const poolH2 = shuffle(split.half2, rng);
      let midAvail = split.middle !== null ? [split.middle] : [];

      // Najpierw obsadź zawodniczkę ze środka (nie może powtórzyć middle — idzie do half1 lub half2)
      const midPrefFirst = rng() < 0.5 ? 'half1' : 'half2';
      for (let m = 0; m < fromMid.length; m++) {
        const p = fromMid[m];
        let peg = null;
        let half = null;
        // Preferuj połówkę, w której jest więcej luzu względem wchodzących z przeciwnej połówki
        const slackH1 = poolH1.length - fromH2.length;
        const slackH2 = poolH2.length - fromH1.length;
        const pickH1 = slackH1 > slackH2 || (slackH1 === slackH2 && midPrefFirst === 'half1');
        if (pickH1 && poolH1.length > 0) {
          peg = poolH1.pop();
          half = 'half1';
        } else if (poolH2.length > 0) {
          peg = poolH2.pop();
          half = 'half2';
        } else if (poolH1.length > 0) {
          peg = poolH1.pop();
          half = 'half1';
        } else if (midAvail.length > 0) {
          peg = midAvail.pop();
          half = 'middle';
          middleNoRepeatOk = false;
        }
        sectorAssignments[p.id] = s.letter;
        pegAssignments[p.id] = peg;
        halfAssignments[p.id] = half;
      }

      // Zawodniczki z half1 -> half2 (ewentualnie middle jeśli half2 pełne przez przejęcie z fromMid)
      const shFromH1 = shuffle(fromH1, rng);
      for (let a = 0; a < shFromH1.length; a++) {
        const p = shFromH1[a];
        let peg = null;
        let half = null;
        if (poolH2.length > 0) {
          peg = poolH2.pop();
          half = 'half2';
        } else if (midAvail.length > 0) {
          peg = midAvail.pop();
          half = 'middle';
        } else if (poolH1.length > 0) {
          peg = poolH1.pop();
          half = 'half1';
          oppositeHalfOk = false;
        }
        sectorAssignments[p.id] = s.letter;
        pegAssignments[p.id] = peg;
        halfAssignments[p.id] = half;
      }

      // Zawodniczki z half2 -> half1 (ewentualnie middle jeśli half1 pełne)
      const shFromH2 = shuffle(fromH2, rng);
      for (let b = 0; b < shFromH2.length; b++) {
        const p = shFromH2[b];
        let peg = null;
        let half = null;
        if (poolH1.length > 0) {
          peg = poolH1.pop();
          half = 'half1';
        } else if (midAvail.length > 0) {
          peg = midAvail.pop();
          half = 'middle';
        } else if (poolH2.length > 0) {
          peg = poolH2.pop();
          half = 'half2';
          oppositeHalfOk = false;
        }
        sectorAssignments[p.id] = s.letter;
        pegAssignments[p.id] = peg;
        halfAssignments[p.id] = half;
      }

      // Nowe zawodniczki bez historii Dnia 1 -> dowolne wolne stanowiska
      const leftover = poolH1.map(function (peg) { return { peg: peg, half: 'half1' }; })
        .concat(poolH2.map(function (peg) { return { peg: peg, half: 'half2' }; }))
        .concat(midAvail.map(function (peg) { return { peg: peg, half: 'middle' }; }));
      const shLeft = shuffle(leftover, rng);
      for (let c = 0; c < fromNone.length; c++) {
        const p = fromNone[c];
        const slot = shLeft[c];
        sectorAssignments[p.id] = s.letter;
        pegAssignments[p.id] = slot.peg;
        halfAssignments[p.id] = slot.half;
      }
    }

    const compliance = [
      {
        rule: 'ZOSW VIII.10',
        ok: oppositeHalfOk && middleNoRepeatOk,
        detail: oppositeHalfOk && middleNoRepeatOk
          ? 'Wszystkie zawodniczki przeszły do przeciwnej połówki/podsektora (stanowisko środkowe bez powtórki).'
          : 'Częściowe ograniczenie pojemności uniemożliwiło pełną zamianę połówek.'
      }
    ];

    return {
      ok: true,
      draw: {
        day: 2,
        type: 'mandatory',
        label: 'Trening Dzień 2 (obowiązkowy)',
        timestamp: new Date().toISOString(),
        sectorAssignments: sectorAssignments,
        pegAssignments: pegAssignments,
        halfAssignments: halfAssignments,
        teamSectors: {},
        compliance: compliance,
        warnings: warnings
      },
      errors: [],
      warnings: warnings
    };
  }

  function drawTraining(competition, day, options) {
    const targetDay = Number(day) === 2 ? 2 : 1;
    const rng = getRng(options);
    const errors = [];
    const warnings = [];

    const layout = buildPegLayout(competition);
    const nonEmptySectors = layout.sectors.filter(function (s) { return s.pegsCount > 0; });
    const eligible = getEligibleParticipants(competition, null);

    if (nonEmptySectors.length === 0 || layout.totalPegs === 0) {
      errors.push('Brak skonfigurowanych sektorów lub stanowisk.');
    }
    if (eligible.length === 0) {
      errors.push('Brak potwierdzonych, aktywnych zawodników do losowania treningu.');
    }
    if (layout.totalPegs > 0 && eligible.length > layout.totalPegs) {
      errors.push(
        'Liczba zawodników (' + eligible.length + ') przekracza liczbę stanowisk (' + layout.totalPegs + ').'
      );
    }
    if (errors.length > 0) {
      return { ok: false, draw: null, errors: errors, warnings: warnings };
    }

    // ZOSW VIII.10 — kategoria kobiet
    if (competition && competition.category === 'kobiety') {
      return drawTrainingWomen(competition, targetDay, layout, eligible, rng);
    }

    // ZOSW VIII.8-9 — grupowanie drużyn w jednym sektorze + zmiana sektora w Dniu 2
    const teamMap = getTeamMap(competition);
    const teamGroups = new Map();
    const individuals = [];

    for (let i = 0; i < eligible.length; i++) {
      const p = eligible[i];
      if (p.teamId) {
        if (!teamGroups.has(p.teamId)) teamGroups.set(p.teamId, []);
        teamGroups.get(p.teamId).push(p);
      } else {
        individuals.push(p);
      }
    }

    const maxSectorCap = Math.max.apply(null, nonEmptySectors.map(function (s) { return s.pegsCount; }));
    teamGroups.forEach(function (members, tid) {
      if (members.length > maxSectorCap) {
        const tObj = teamMap.get(tid);
        errors.push(
          'Drużyna „' + (tObj ? tObj.name : tid) + '” (' + members.length +
          ' zawodników) nie mieści się w żadnym pojedynczym sektorze na trening (maks. pojemność sektora: ' +
          maxSectorCap + ', ZOSW VIII.8).'
        );
      }
    });

    if (errors.length > 0) {
      return { ok: false, draw: null, errors: errors, warnings: warnings };
    }

    const day1 = competition && competition.training ? competition.training.day1 : null;
    const hasDay1 = Boolean(targetDay === 2 && day1 && day1.sectorAssignments && Object.keys(day1.sectorAssignments).length > 0);

    if (targetDay === 2 && !hasDay1) {
      warnings.push('Brak zapisanego Treningu Dzień 1 — losowanie Dnia 2 bez weryfikacji zmiany sektora (ZOSW VIII.9).');
    }
    if (targetDay === 2 && hasDay1 && nonEmptySectors.length < 2) {
      warnings.push('Skonfigurowano tylko 1 sektor — zmiana sektora między Dniem 1 a Dniem 2 (ZOSW VIII.9) wymaga minimum 2 sektorów.');
    }

    const enforceRotation = hasDay1 && nonEmptySectors.length >= 2;

    // Zbuduj bloki do spakowania w sektory: każda drużyna = 1 niepodzielny blok, każdy indywidualny = blok rozmiaru 1
    const blocks = [];
    teamGroups.forEach(function (members, tid) {
      const forbidden = new Set();
      if (enforceRotation) {
        if (day1.teamSectors && day1.teamSectors[tid]) {
          forbidden.add(day1.teamSectors[tid]);
        }
        for (let i = 0; i < members.length; i++) {
          const prevSec = day1.sectorAssignments[members[i].id];
          if (prevSec) forbidden.add(prevSec);
        }
      }
      blocks.push({
        type: 'team',
        id: tid,
        members: members,
        size: members.length,
        forbidden: forbidden
      });
    });

    for (let i = 0; i < individuals.length; i++) {
      const p = individuals[i];
      const forbidden = new Set();
      if (enforceRotation && day1.sectorAssignments[p.id]) {
        forbidden.add(day1.sectorAssignments[p.id]);
      }
      blocks.push({
        type: 'individual',
        id: p.id,
        members: [p],
        size: 1,
        forbidden: forbidden
      });
    }

    // Sprawdź czy każdy blok ma przynajmniej 1 dozwolony sektor mieszczący jego rozmiar
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const feasible = nonEmptySectors.some(function (s) {
        return s.pegsCount >= b.size && !b.forbidden.has(s.letter);
      });
      if (!feasible) {
        const label = b.type === 'team'
          ? ('Drużyna „' + (teamMap.get(b.id) ? teamMap.get(b.id).name : b.id) + '”')
          : ('Zawodnik ' + b.members[0].firstName + ' ' + b.members[0].lastName);
        return {
          ok: false,
          draw: null,
          errors: [
            label + ' nie ma żadnego dostępnego innego sektora o wystarczającej liczbie stanowisk na Dzień 2 treningu (ZOSW VIII.9).'
          ],
          warnings: warnings
        };
      }
    }

    // Backtracking bin-packing z losowaniem kolejności i równoważeniem zapełnienia sektorów
    function packBlocks() {
      const orderedBlocks = shuffle(blocks, rng).sort(function (a, b) {
        if (b.size !== a.size) return b.size - a.size;
        return b.forbidden.size - a.forbidden.size;
      });

      const used = {};
      for (let i = 0; i < nonEmptySectors.length; i++) {
        used[nonEmptySectors[i].letter] = 0;
      }
      const blockToSector = new Array(orderedBlocks.length);
      let nodes = 0;
      const MAX_NODES = 40000;

      function dfs(idx) {
        if (idx === orderedBlocks.length) return true;
        nodes++;
        if (nodes > MAX_NODES) return false;

        const b = orderedBlocks[idx];
        const candidates = nonEmptySectors
          .filter(function (s) {
            return !b.forbidden.has(s.letter) && used[s.letter] + b.size <= s.pegsCount;
          });

        if (candidates.length === 0) return false;

        // Preferuj mniej obciążone sektory (z losowaniem na remisach), aby równo rozłożyć zawodników
        const sortedCands = shuffle(candidates, rng).sort(function (a, bSec) {
          const loadA = used[a.letter] / a.pegsCount;
          const loadB = used[bSec.letter] / bSec.pegsCount;
          if (Math.abs(loadA - loadB) > 0.05) return loadA - loadB;
          return (bSec.pegsCount - used[bSec.letter]) - (a.pegsCount - used[a.letter]);
        });

        for (let c = 0; c < sortedCands.length; c++) {
          const sec = sortedCands[c].letter;
          used[sec] += b.size;
          blockToSector[idx] = sec;
          if (dfs(idx + 1)) return true;
          used[sec] -= b.size;
        }
        return false;
      }

      if (!dfs(0)) return null;
      return { orderedBlocks: orderedBlocks, blockToSector: blockToSector };
    }

    let packed = null;
    for (let attempt = 0; attempt < 10 && !packed; attempt++) {
      packed = packBlocks();
    }

    if (!packed) {
      return {
        ok: false,
        draw: null,
        errors: [
          'Nie udało się rozmieścić wszystkich drużyn i zawodników indywidualnych w innych sektorach na Dzień 2 treningu przy zadanych pojemnościach sektorów (ZOSW VIII.8–9).'
        ],
        warnings: warnings
      };
    }

    // Przydziel konkretne stanowiska w sektorach (grupowanie członków tej samej drużyny obok siebie)
    const blocksBySector = {};
    for (let i = 0; i < nonEmptySectors.length; i++) {
      blocksBySector[nonEmptySectors[i].letter] = [];
    }
    const teamSectors = {};
    for (let i = 0; i < packed.orderedBlocks.length; i++) {
      const b = packed.orderedBlocks[i];
      const sec = packed.blockToSector[i];
      blocksBySector[sec].push(b);
      if (b.type === 'team') {
        teamSectors[b.id] = sec;
      }
    }

    const sectorAssignments = {};
    const pegAssignments = {};

    for (let i = 0; i < nonEmptySectors.length; i++) {
      const s = nonEmptySectors[i];
      const secBlocks = shuffle(blocksBySector[s.letter], rng);
      let pegCursor = s.startPeg;
      for (let j = 0; j < secBlocks.length; j++) {
        const members = shuffle(secBlocks[j].members, rng);
        for (let m = 0; m < members.length; m++) {
          sectorAssignments[members[m].id] = s.letter;
          pegAssignments[members[m].id] = pegCursor;
          pegCursor++;
        }
      }
    }

    // Weryfikacja zgodności ZOSW VIII.8-9
    let teamGroupedOk = true;
    teamGroups.forEach(function (members) {
      const secs = new Set(members.map(function (m) { return sectorAssignments[m.id]; }));
      if (secs.size > 1) teamGroupedOk = false;
    });

    let rotationOk = true;
    if (enforceRotation) {
      for (let i = 0; i < eligible.length; i++) {
        const p = eligible[i];
        if (day1.sectorAssignments[p.id] && day1.sectorAssignments[p.id] === sectorAssignments[p.id]) {
          rotationOk = false;
        }
      }
    }

    const compliance = [
      {
        rule: 'ZOSW VIII.8',
        ok: teamGroupedOk,
        detail: teamGroups.size > 0
          ? 'Zawodnicy należący do tej samej drużyny zostali zgrupowani w tym samym sektorze treningowym.'
          : 'Losowanie treningu dla zawodników indywidualnych.'
      }
    ];

    if (targetDay === 2 && enforceRotation) {
      compliance.push({
        rule: 'ZOSW VIII.9',
        ok: rotationOk,
        detail: rotationOk
          ? 'Każda drużyna i każdy zawodnik indywidualny wylosował inny sektor niż podczas Treningu Dzień 1.'
          : 'Błąd: wykryto powtórkę sektora względem Treningu Dzień 1.'
      });
    }

    return {
      ok: true,
      draw: {
        day: targetDay,
        type: targetDay === 1 ? 'optional' : 'mandatory',
        label: targetDay === 1 ? 'Trening Dzień 1 (nieobowiązkowy)' : 'Trening Dzień 2 (obowiązkowy)',
        timestamp: new Date().toISOString(),
        sectorAssignments: sectorAssignments,
        pegAssignments: pegAssignments,
        halfAssignments: {},
        teamSectors: teamSectors,
        compliance: compliance,
        warnings: warnings
      },
      errors: [],
      warnings: warnings
    };
  }

  // ---------------------------------------------------------------------------
  // Eksport API
  // ---------------------------------------------------------------------------

  ZOSW.Draw = {
    buildPegLayout: buildPegLayout,
    getPreviousPrivilegedHolders: getPreviousPrivilegedHolders,
    validateDrawReadiness: validateDrawReadiness,
    drawSectors: drawSectors,
    drawPegs: drawPegs,
    drawRoundFull: drawRoundFull,
    drawTraining: drawTraining,
    getEligibleParticipants: getEligibleParticipants
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ZOSW.Draw;
  }
})(typeof window !== 'undefined' ? window : globalThis);
