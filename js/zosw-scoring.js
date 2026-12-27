/**
 * ZOSW Część 3 (Dyscyplina spławikowa, 12.09.2026) — Silnik punktacji, klasyfikacji sektorowej, indywidualnej i drużynowej.
 * Rozdziały III.8-9, II.19-20, XII oraz XIII.
 * Kompatybilny z file:// w Google Chrome (brak ES modules) oraz Node.js (testy jednostkowe).
 */
(function (root) {
  'use strict';

  const ZOSW = (root.ZOSW = root.ZOSW || {});
  const EPS = 1e-9;

  function approxEqual(a, b) {
    return Math.abs(a - b) < EPS;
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

  function getTeamMap(competition) {
    const map = new Map();
    const list = (competition && Array.isArray(competition.teams)) ? competition.teams : [];
    for (let i = 0; i < list.length; i++) {
      if (list[i] && list[i].id) {
        map.set(list[i].id, list[i]);
      }
    }
    return map;
  }

  function getPreRoundSubstitutions(competition, round) {
    const subs = (competition && Array.isArray(competition.substitutions)) ? competition.substitutions : [];
    const targetRound = Number(round);
    return subs.filter(function (s) {
      return s && Number(s.round) === targetRound && !s.duringRound && s.outParticipantId && s.inParticipantId;
    });
  }

  function getEffectiveTeamId(competition, participant, round, pMap) {
    if (!participant) return null;
    if (participant.teamId) return participant.teamId;
    const subs = getPreRoundSubstitutions(competition, round);
    for (let i = 0; i < subs.length; i++) {
      if (subs[i].inParticipantId === participant.id) {
        const outP = pMap.get(subs[i].outParticipantId);
        if (outP && outP.teamId) return outP.teamId;
      }
    }
    return null;
  }

  function formatFullName(p) {
    if (!p) return 'Nieznany zawodnik';
    return ((p.lastName || '') + ' ' + (p.firstName || '')).trim() || p.id;
  }

  /**
   * Zbiera zbiór ID zawodników zdyskwalifikowanych w całych zawodach (dsq_all, ZOSW XIII.10).
   */
  function getDsqAllParticipantIds(competition) {
    const set = new Set();
    if (!competition || !competition.results) return set;
    const roundKeys = Object.keys(competition.results);
    for (let i = 0; i < roundKeys.length; i++) {
      const rResults = competition.results[roundKeys[i]];
      if (!rResults || typeof rResults !== 'object') continue;
      const pids = Object.keys(rResults);
      for (let j = 0; j < pids.length; j++) {
        const entry = rResults[pids[j]];
        if (entry && entry.status === 'dsq_all') {
          set.add(pids[j]);
        }
      }
    }
    return set;
  }

  /**
   * Buduje mapę układu stanowisk korzystając z ZOSW.Draw.buildPegLayout (lub fallback).
   */
  function getLayout(competition) {
    if (ZOSW.Draw && typeof ZOSW.Draw.buildPegLayout === 'function') {
      return ZOSW.Draw.buildPegLayout(competition);
    }
    // Minimalny fallback gdyby ktoś załadował sam zosw-scoring.js
    const sectors = (competition && Array.isArray(competition.sectors)) ? competition.sectors : [];
    const pegs = [];
    let cur = 1;
    const builtSectors = sectors.map(function (s, idx) {
      const letter = s.letter || String.fromCharCode(65 + idx);
      const count = Math.max(0, parseInt(s.pegsCount, 10) || 0);
      const startPeg = count > 0 ? cur : null;
      const endPeg = count > 0 ? cur + count - 1 : null;
      for (let i = 0; i < count; i++) {
        pegs.push({ peg: cur + i, sector: letter, subsector: null, isBalancing: false, isPrivileged: false });
      }
      cur += count;
      return { letter: letter, pegsCount: count, startPeg: startPeg, endPeg: endPeg, subsectors: [] };
    });
    return { sectors: builtSectors, pegs: pegs, totalPegs: pegs.length, privilegedPegs: [] };
  }

  // ---------------------------------------------------------------------------
  // 1. calculateNetWeight (ZOSW XII.1, XII.5-6, XIII.2-3, Karta Startowa str. 23)
  // ---------------------------------------------------------------------------

  function calculateNetWeight(entry) {
    if (!entry || typeof entry !== 'object') {
      return { rawWeight: 0, undersizedDeduction: 0, dirtyDeduction: 0, finalWeight: 0 };
    }

    const status = entry.status || 'ok';
    if (status !== 'ok') {
      return { rawWeight: 0, undersizedDeduction: 0, dirtyDeduction: 0, finalWeight: 0 };
    }

    const validWeight = Math.max(0, Number(entry.validWeightGrams) || 0);
    // ZOSW XII.6: w przypadku złowienia ryb, których waga wskazuje 0g, ustala się 5g
    const rawWeight = (validWeight === 0 && Boolean(entry.caughtZeroGrams)) ? 5 : validWeight;

    // ZOSW XIII.2: za ryby niewymiarowe odlicza się 2x ich wagę
    const undersizedWeight = Math.max(0, Number(entry.undersizedWeightGrams) || 0);
    const undersizedDeduction = 2 * undersizedWeight;

    // ZOSW XII.5: jeśli kara za niewymiarowe > waga wymiarowych -> 0 pkt wagowych
    const afterUndersized = Math.max(0, rawWeight - undersizedDeduction);

    // ZOSW XIII.3: za ryby zabrudzone ziemią lub zanętą odlicza się 5% pkt wagowych
    const dirtyDeduction = entry.dirtyFishPenalty ? Math.round(afterUndersized * 0.05) : 0;

    const finalWeight = Math.max(0, afterUndersized - dirtyDeduction);

    return {
      rawWeight: rawWeight,
      undersizedDeduction: undersizedDeduction,
      dirtyDeduction: dirtyDeduction,
      finalWeight: finalWeight
    };
  }

  // ---------------------------------------------------------------------------
  // 2. calculateRoundStandings (ZOSW III.8-9, II.20, XII.1-18, XIII.4-10)
  // ---------------------------------------------------------------------------

  function scoreUnitRows(unitRows, maxUnitSize) {
    const activeRows = [];
    const dnsRows = [];
    const dsqRows = [];

    for (let i = 0; i < unitRows.length; i++) {
      const row = unitRows[i];
      if (row.status === 'dsq_round' || row.status === 'dsq_all') {
        dsqRows.push(row);
      } else if (row.status === 'dns') {
        dnsRows.push(row);
      } else {
        activeRows.push(row);
      }
    }

    // DSQ i DNS otrzymują (maxUnitSize + 1) punktów sektorowych i nie zajmują miejsc w klasyfikacji,
    // dzięki czemu pozostali zawodnicy przesuwają się w górę (ZOSW XII.3, XII.17).
    const maxPenaltyPoints = maxUnitSize + 1;
    for (let i = 0; i < dsqRows.length; i++) {
      dsqRows[i].rank = null;
      dsqRows[i].isTie = false;
      dsqRows[i].baseSectorPoints = maxPenaltyPoints;
      dsqRows[i].totalSectorPoints = maxPenaltyPoints;
    }
    for (let i = 0; i < dnsRows.length; i++) {
      dnsRows[i].rank = null;
      dnsRows[i].isTie = false;
      dnsRows[i].baseSectorPoints = maxPenaltyPoints;
      dnsRows[i].totalSectorPoints = maxPenaltyPoints;
    }

    // Podziel aktywnych na zawodników z wagą > 0 oraz z wagą == 0 (nie złowili ryby / wyzerowani karą)
    const positiveRows = activeRows
      .filter(function (r) { return r.finalWeight > 0; })
      .sort(function (a, b) {
        if (b.finalWeight !== a.finalWeight) return b.finalWeight - a.finalWeight;
        return a.peg - b.peg;
      });

    const zeroRows = activeRows
      .filter(function (r) { return r.finalWeight === 0; })
      .sort(function (a, b) { return a.peg - b.peg; });

    // Klasyfikacja zawodników z wagą > 0 (ZOSW XII.13-14: remisy otrzymują średnie miejsce)
    let cursor = 0;
    while (cursor < positiveRows.length) {
      const weight = positiveRows[cursor].finalWeight;
      let endIdx = cursor;
      while (endIdx + 1 < positiveRows.length && positiveRows[endIdx + 1].finalWeight === weight) {
        endIdx++;
      }
      const startRank = cursor + 1;
      const endRank = endIdx + 1;
      const avgRank = (startRank + endRank) / 2;
      const isTie = endIdx > cursor;

      for (let j = cursor; j <= endIdx; j++) {
        const row = positiveRows[j];
        row.rank = startRank;
        row.isTie = isTie;
        row.baseSectorPoints = avgRank;
        // ZOSW XII.4: punkty karne dodawane bez przesuwania pozostałych zawodników
        row.totalSectorPoints = avgRank + row.sectorPenaltyPoints;
      }
      cursor = endIdx + 1;
    }

    // Klasyfikacja zawodników z wagą 0 (ZOSW XII.15-16)
    if (zeroRows.length > 0) {
      const unassignedStart = positiveRows.length + 1;
      const unassignedEnd = activeRows.length;
      const zeroPoints = zeroRows.length === 1
        ? unassignedEnd
        : (unassignedStart + unassignedEnd) / 2;
      const isTie = zeroRows.length > 1;

      for (let i = 0; i < zeroRows.length; i++) {
        const row = zeroRows[i];
        row.rank = unassignedStart;
        row.isTie = isTie;
        row.baseSectorPoints = zeroPoints;
        row.totalSectorPoints = zeroPoints + row.sectorPenaltyPoints;
      }
    }

    // Posortuj do prezentacji: aktywni (po punktach łącznych, bazowych, wadze malejąco), potem DNS, potem DSQ
    const sorted = positiveRows.concat(zeroRows).sort(function (a, b) {
      if (!approxEqual(a.totalSectorPoints, b.totalSectorPoints)) {
        return a.totalSectorPoints - b.totalSectorPoints;
      }
      if (!approxEqual(a.baseSectorPoints, b.baseSectorPoints)) {
        return a.baseSectorPoints - b.baseSectorPoints;
      }
      if (b.finalWeight !== a.finalWeight) return b.finalWeight - a.finalWeight;
      return a.peg - b.peg;
    });

    dnsRows.sort(function (a, b) { return a.peg - b.peg; });
    dsqRows.sort(function (a, b) { return a.peg - b.peg; });

    return sorted.concat(dnsRows, dsqRows);
  }

  function calculateRoundStandings(competition, round) {
    const targetRound = Number(round);
    const draw = competition && competition.draws ? competition.draws[String(targetRound)] : null;

    if (!draw || !draw.pegAssignments || Object.keys(draw.pegAssignments).length === 0) {
      return {
        round: targetRound,
        maxUnitSize: 0,
        units: [],
        byParticipant: {},
        teamRound: []
      };
    }

    const layout = getLayout(competition);
    const pMap = getParticipantMap(competition);
    const tMap = getTeamMap(competition);
    const dsqAllSet = getDsqAllParticipantIds(competition);
    const roundResults = (competition.results && competition.results[String(targetRound)]) || {};
    const useSubsectors = Boolean(competition && competition.useSubsectors);

    const pegInfoMap = new Map();
    for (let i = 0; i < layout.pegs.length; i++) {
      pegInfoMap.set(layout.pegs[i].peg, layout.pegs[i]);
    }

    // Zbuduj surowe wiersze z losowania pogrupowane po sektorach
    const bySector = new Map();
    for (let i = 0; i < layout.sectors.length; i++) {
      bySector.set(layout.sectors[i].letter, []);
    }

    const pids = Object.keys(draw.pegAssignments);
    for (let i = 0; i < pids.length; i++) {
      const pid = pids[i];
      const pegNum = Number(draw.pegAssignments[pid]);
      const pegInfo = pegInfoMap.get(pegNum);
      const sector = (draw.sectorAssignments && draw.sectorAssignments[pid]) || (pegInfo ? pegInfo.sector : 'A');
      const p = pMap.get(pid) || { id: pid, firstName: '', lastName: pid };
      const teamId = getEffectiveTeamId(competition, p, targetRound, pMap);
      const teamObj = teamId ? tMap.get(teamId) : null;

      const rawEntry = roundResults[pid] || {};
      const effectiveStatus = dsqAllSet.has(pid) ? 'dsq_all' : (rawEntry.status || 'ok');
      const entryForCalc = Object.assign({}, rawEntry, { status: effectiveStatus });
      const weights = calculateNetWeight(entryForCalc);
      const sectorPenaltyPoints = effectiveStatus === 'ok'
        ? Math.max(0, Number(rawEntry.sectorPenaltyPoints) || 0)
        : 0;

      const row = {
        participantId: pid,
        firstName: p.firstName || '',
        lastName: p.lastName || '',
        fullName: formatFullName(p),
        club: p.club || (teamObj ? teamObj.club || '' : ''),
        teamId: teamId,
        teamName: teamObj ? teamObj.name : null,
        isReserve: Boolean(p.isReserve),
        sector: sector,
        subsector: pegInfo ? pegInfo.subsector : null,
        unitId: sector,
        peg: pegNum,
        isPrivileged: Boolean(pegInfo && pegInfo.isPrivileged),
        isBalancingRow: false,
        status: effectiveStatus,
        validWeightGrams: Math.max(0, Number(rawEntry.validWeightGrams) || 0),
        caughtZeroGrams: Boolean(rawEntry.caughtZeroGrams),
        undersizedWeightGrams: Math.max(0, Number(rawEntry.undersizedWeightGrams) || 0),
        dirtyFishPenalty: Boolean(rawEntry.dirtyFishPenalty),
        rawWeight: weights.rawWeight,
        undersizedDeduction: weights.undersizedDeduction,
        dirtyDeduction: weights.dirtyDeduction,
        finalWeight: weights.finalWeight,
        rank: null,
        isTie: false,
        baseSectorPoints: 0,
        sectorPenaltyPoints: sectorPenaltyPoints,
        totalSectorPoints: 0,
        notes: rawEntry.notes || ''
      };

      if (!bySector.has(sector)) bySector.set(sector, []);
      bySector.get(sector).push(row);
    }

    // Zbuduj jednostki klasyfikacyjne (sektory lub podsektory z zawodnikiem wyrównawczym III.8-9)
    const rawUnits = [];
    const sectorOrder = layout.sectors.map(function (s) { return s.letter; });
    bySector.forEach(function (_rows, secLetter) {
      if (sectorOrder.indexOf(secLetter) === -1) sectorOrder.push(secLetter);
    });

    for (let i = 0; i < sectorOrder.length; i++) {
      const secLetter = sectorOrder[i];
      const secRows = (bySector.get(secLetter) || []).slice().sort(function (a, b) {
        return a.peg - b.peg;
      });
      if (secRows.length === 0) continue;

      if (!useSubsectors || secRows.length < 2) {
        const unitId = useSubsectors ? (secLetter + '1') : secLetter;
        for (let r = 0; r < secRows.length; r++) {
          secRows[r].unitId = unitId;
          secRows[r].subsector = useSubsectors ? unitId : null;
        }
        rawUnits.push({
          id: unitId,
          sector: secLetter,
          isSubsector: useSubsectors,
          balancingPeg: null,
          rows: secRows
        });
      } else {
        // ZOSW III.8-9: podział sektora na dwa podsektory A1 i A2.
        // Przy nieparzystej liczbie startujących (2k+1): A1 ma k+1 (niższe stanowiska),
        // ostatni z A1 (środkowy) jest zawodnikiem wyrównawczym doliczanym również do A2!
        const n = secRows.length;
        const isOdd = n % 2 === 1;
        const splitCount = Math.ceil(n / 2);

        const sub1Rows = secRows.slice(0, splitCount);
        const sub2OwnRows = secRows.slice(splitCount);
        const sub1Id = secLetter + '1';
        const sub2Id = secLetter + '2';

        for (let r = 0; r < sub1Rows.length; r++) {
          sub1Rows[r].unitId = sub1Id;
          sub1Rows[r].subsector = sub1Id;
        }
        for (let r = 0; r < sub2OwnRows.length; r++) {
          sub2OwnRows[r].unitId = sub2Id;
          sub2OwnRows[r].subsector = sub2Id;
        }

        const balancingSource = isOdd ? sub1Rows[sub1Rows.length - 1] : null;
        const sub2Rows = sub2OwnRows.slice();

        if (balancingSource) {
          const virtualRow = Object.assign({}, balancingSource, {
            unitId: sub2Id,
            isBalancingRow: true,
            sectorPenaltyPoints: 0
          });
          sub2Rows.push(virtualRow);
        }

        rawUnits.push({
          id: sub1Id,
          sector: secLetter,
          isSubsector: true,
          balancingPeg: balancingSource ? balancingSource.peg : null,
          rows: sub1Rows
        });
        rawUnits.push({
          id: sub2Id,
          sector: secLetter,
          isSubsector: true,
          balancingPeg: balancingSource ? balancingSource.peg : null,
          rows: sub2Rows
        });
      }
    }

    // Najliczniej obsadzony podsektor lub sektor (ZOSW XII.3, XII.17, XII.18)
    let maxUnitSize = 0;
    for (let i = 0; i < rawUnits.length; i++) {
      if (rawUnits[i].rows.length > maxUnitSize) {
        maxUnitSize = rawUnits[i].rows.length;
      }
    }

    // Punktuj każdą jednostkę
    const units = [];
    const byParticipant = {};

    for (let i = 0; i < rawUnits.length; i++) {
      const u = rawUnits[i];
      const scoredRows = scoreUnitRows(u.rows, maxUnitSize);
      const activeCount = scoredRows.filter(function (r) { return r.status === 'ok'; }).length;

      for (let j = 0; j < scoredRows.length; j++) {
        const row = scoredRows[j];
        // ZOSW III.9: zawodnik wyrównawczy otrzymuje punkty sektorowe z pierwszego podsektora (A1),
        // więc wiersz wirtualny w A2 NIE nadpisuje jego wyniku w byParticipant!
        if (!row.isBalancingRow) {
          byParticipant[row.participantId] = row;
        }
      }

      units.push({
        id: u.id,
        sector: u.sector,
        isSubsector: u.isSubsector,
        totalCount: scoredRows.length,
        activeCount: activeCount,
        balancingPeg: u.balancingPeg,
        rows: scoredRows
      });
    }

    // ZOSW II.20: zawodnik zastąpiony przez rezerwowego PRZED rozpoczęciem tury otrzymuje punkty za nieobecność
    const preSubs = getPreRoundSubstitutions(competition, targetRound);
    for (let i = 0; i < preSubs.length; i++) {
      const outId = preSubs[i].outParticipantId;
      if (byParticipant[outId]) continue;
      const outP = pMap.get(outId);
      if (!outP) continue;
      const outTeamObj = outP.teamId ? tMap.get(outP.teamId) : null;
      byParticipant[outId] = {
        participantId: outId,
        firstName: outP.firstName || '',
        lastName: outP.lastName || '',
        fullName: formatFullName(outP),
        club: outP.club || (outTeamObj ? outTeamObj.club || '' : ''),
        teamId: outP.teamId || null,
        teamName: outTeamObj ? outTeamObj.name : null,
        isReserve: Boolean(outP.isReserve),
        sector: null,
        subsector: null,
        unitId: null,
        peg: null,
        isPrivileged: false,
        isBalancingRow: false,
        substitutedOut: true,
        status: dsqAllSet.has(outId) ? 'dsq_all' : 'dns',
        validWeightGrams: 0,
        caughtZeroGrams: false,
        undersizedWeightGrams: 0,
        dirtyFishPenalty: false,
        rawWeight: 0,
        undersizedDeduction: 0,
        dirtyDeduction: 0,
        finalWeight: 0,
        rank: null,
        isTie: false,
        baseSectorPoints: maxUnitSize + 1,
        sectorPenaltyPoints: 0,
        totalSectorPoints: maxUnitSize + 1,
        notes: 'Zastąpiony przed turą przez rezerwowego (ZOSW II.20)'
      };
    }

    // Klasyfikacja drużynowa w turze (ZOSW XII.18)
    const teams = (competition && Array.isArray(competition.teams)) ? competition.teams : [];
    const nonEmptySectorsCount = layout.sectors.filter(function (s) { return s.pegsCount > 0; }).length;
    const expectedSlots = nonEmptySectorsCount > 0 ? nonEmptySectorsCount : units.length;

    const teamRound = [];
    for (let i = 0; i < teams.length; i++) {
      const team = teams[i];
      if (!team || !team.id) continue;

      const memberRows = [];
      Object.keys(byParticipant).forEach(function (pid) {
        const row = byParticipant[pid];
        if (row.substitutedOut) return; // Zastąpionego przed turą zastępuje rezerwowy w drużynie (II.20)
        if (row.teamId === team.id) {
          memberRows.push(row);
        }
      });

      memberRows.sort(function (a, b) {
        if (a.sector !== b.sector) return String(a.sector).localeCompare(String(b.sector));
        return (a.peg || 0) - (b.peg || 0);
      });

      let ptsSum = 0;
      let weightSum = 0;
      for (let m = 0; m < memberRows.length; m++) {
        ptsSum += memberRows[m].totalSectorPoints;
        weightSum += memberRows[m].finalWeight;
      }

      const missingSlots = Math.max(0, expectedSlots - memberRows.length);
      const missingPenaltyPoints = missingSlots * (maxUnitSize + 1);

      teamRound.push({
        teamId: team.id,
        teamName: team.name || team.id,
        club: team.club || '',
        rank: 0,
        exAequo: false,
        memberCount: memberRows.length,
        expectedSlots: expectedSlots,
        missingSlots: missingSlots,
        missingPenaltyPoints: missingPenaltyPoints,
        totalSectorPoints: ptsSum + missingPenaltyPoints,
        totalWeight: weightSum,
        members: memberRows
      });
    }

    teamRound.sort(function (a, b) {
      if (!approxEqual(a.totalSectorPoints, b.totalSectorPoints)) {
        return a.totalSectorPoints - b.totalSectorPoints;
      }
      if (b.totalWeight !== a.totalWeight) return b.totalWeight - a.totalWeight;
      return a.teamName.localeCompare(b.teamName, 'pl');
    });

    // Przypisz miejsca z obsługą ex aequo (ZOSW XII.22-23)
    assignExAequoRanks(teamRound, 1, function (a, b) {
      return approxEqual(a.totalSectorPoints, b.totalSectorPoints) && a.totalWeight === b.totalWeight;
    });

    return {
      round: targetRound,
      maxUnitSize: maxUnitSize,
      units: units,
      byParticipant: byParticipant,
      teamRound: teamRound
    };
  }

  /**
   * Nadaje miejsca z poprawnym przeskokiem po ex aequo (np. 1, 2, 2, 4 — ZOSW XII.22-23).
   */
  function assignExAequoRanks(sortedList, startRank, isEqualFn) {
    let i = 0;
    while (i < sortedList.length) {
      let j = i;
      while (j + 1 < sortedList.length && isEqualFn(sortedList[i], sortedList[j + 1])) {
        j++;
      }
      const rank = startRank + i;
      const isTie = j > i;
      for (let k = i; k <= j; k++) {
        sortedList[k].rank = rank;
        sortedList[k].exAequo = isTie;
      }
      i = j + 1;
    }
  }

  // ---------------------------------------------------------------------------
  // 3. calculateOverallStandings (ZOSW XII.19-24)
  // ---------------------------------------------------------------------------

  function calculateOverallStandings(competition) {
    const roundsCount = Math.max(1, parseInt(competition && competition.roundsCount, 10) || 2);
    const roundsCalculated = [];
    const roundStandingsMap = {};

    // Zbierz wszystkie tury z przeprowadzonym losowaniem (1..roundsCount oraz ewentualne wyższe klucze)
    const candidateRounds = new Set();
    for (let r = 1; r <= roundsCount; r++) {
      candidateRounds.add(r);
    }
    if (competition && competition.draws) {
      Object.keys(competition.draws).forEach(function (k) {
        const num = Number(k);
        if (Number.isFinite(num) && num >= 1) candidateRounds.add(num);
      });
    }

    const sortedCandidates = Array.from(candidateRounds).sort(function (a, b) { return a - b; });
    for (let i = 0; i < sortedCandidates.length; i++) {
      const r = sortedCandidates[i];
      const draw = competition && competition.draws ? competition.draws[String(r)] : null;
      if (draw && draw.pegAssignments && Object.keys(draw.pegAssignments).length > 0) {
        roundsCalculated.push(r);
        roundStandingsMap[r] = calculateRoundStandings(competition, r);
      }
    }

    if (roundsCalculated.length === 0) {
      return {
        roundsCalculated: [],
        individual: [],
        team: []
      };
    }

    const pMap = getParticipantMap(competition);
    const tMap = getTeamMap(competition);
    const dsqAllSet = getDsqAllParticipantIds(competition);

    // Zbierz wszystkich zawodników występujących w obliczonej liczbie tur
    const participantIdsSet = new Set();
    for (let i = 0; i < roundsCalculated.length; i++) {
      const rs = roundStandingsMap[roundsCalculated[i]];
      Object.keys(rs.byParticipant).forEach(function (pid) {
        participantIdsSet.add(pid);
      });
    }

    const allIndividual = [];
    participantIdsSet.forEach(function (pid) {
      const p = pMap.get(pid) || { id: pid, firstName: '', lastName: pid };
      const teamObj = p.teamId ? tMap.get(p.teamId) : null;

      let roundsParticipated = 0;
      const roundsDetail = {};

      for (let i = 0; i < roundsCalculated.length; i++) {
        const r = roundsCalculated[i];
        const rs = roundStandingsMap[r];
        const row = rs.byParticipant[pid];
        if (row && !row.substitutedOut) {
          roundsParticipated++;
        }
      }

      // ZOSW XII.24: zawodnik rezerwowy uczestniczący tylko w jednej turze klasyfikowany na końcu
      const isSingleRoundReserve = Boolean(
        p.isReserve && roundsParticipated === 1 && roundsCalculated.length > 1
      );

      let totalSectorPoints = 0;
      let totalWeight = 0;
      let bestRoundWeight = 0;
      let allRoundsDsq = true;
      let hasDsqAll = dsqAllSet.has(pid);

      for (let i = 0; i < roundsCalculated.length; i++) {
        const r = roundsCalculated[i];
        const rs = roundStandingsMap[r];
        const row = rs.byParticipant[pid];

        if (row) {
          roundsDetail[r] = {
            round: r,
            sector: row.sector,
            subsector: row.subsector,
            peg: row.peg,
            finalWeight: row.finalWeight,
            baseSectorPoints: row.baseSectorPoints,
            sectorPenaltyPoints: row.sectorPenaltyPoints,
            totalSectorPoints: row.totalSectorPoints,
            status: row.status
          };

          totalSectorPoints += row.totalSectorPoints;
          totalWeight += row.finalWeight;
          if (row.finalWeight > bestRoundWeight) {
            bestRoundWeight = row.finalWeight;
          }

          if (row.status === 'dsq_all') hasDsqAll = true;
          if (row.status !== 'dsq_round' && row.status !== 'dsq_all') {
            allRoundsDsq = false;
          }
        } else if (!isSingleRoundReserve) {
          // Nieobecny w tej turze zawodnik nierezerwowy -> punkty za nieobecność (XII.17)
          const dnsPts = rs.maxUnitSize + 1;
          roundsDetail[r] = {
            round: r,
            sector: null,
            subsector: null,
            peg: null,
            finalWeight: 0,
            baseSectorPoints: dnsPts,
            sectorPenaltyPoints: 0,
            totalSectorPoints: dnsPts,
            status: hasDsqAll ? 'dsq_all' : 'dns'
          };
          totalSectorPoints += dnsPts;
          if (!hasDsqAll) allRoundsDsq = false;
        }
      }

      // ZOSW XII.20 + XIII.10: DSQ w całych zawodach, DSQ we wszystkich turach lub 0 ryb we wszystkich turach -> NKL
      let status = 'classified';
      let nklReason = null;
      if (hasDsqAll) {
        status = 'nkl';
        nklReason = 'DSQ w całych zawodach (ZOSW XIII.10)';
      } else if (allRoundsDsq) {
        status = 'nkl';
        nklReason = 'DSQ we wszystkich turach (ZOSW XII.20)';
      } else if (totalWeight === 0) {
        status = 'nkl';
        nklReason = 'Brak złowionych ryb we wszystkich turach (ZOSW XII.20)';
      }

      allIndividual.push({
        participantId: pid,
        firstName: p.firstName || '',
        lastName: p.lastName || '',
        fullName: formatFullName(p),
        club: p.club || (teamObj ? teamObj.club || '' : ''),
        teamId: p.teamId || null,
        teamName: teamObj ? teamObj.name : null,
        isReserve: Boolean(p.isReserve),
        isSingleRoundReserve: isSingleRoundReserve,
        rank: null,
        exAequo: false,
        status: status,
        nklReason: nklReason,
        totalSectorPoints: totalSectorPoints,
        totalWeight: totalWeight,
        bestRoundWeight: bestRoundWeight,
        roundsParticipated: roundsParticipated,
        rounds: roundsDetail
      });
    });

    function compareIndividual(a, b) {
      // ZOSW XII.19: mniejsza suma pkt sektorowych -> większa suma wag -> najwyższa waga z jednej tury
      if (!approxEqual(a.totalSectorPoints, b.totalSectorPoints)) {
        return a.totalSectorPoints - b.totalSectorPoints;
      }
      if (b.totalWeight !== a.totalWeight) {
        return b.totalWeight - a.totalWeight;
      }
      if (b.bestRoundWeight !== a.bestRoundWeight) {
        return b.bestRoundWeight - a.bestRoundWeight;
      }
      return a.fullName.localeCompare(b.fullName, 'pl');
    }

    function equalIndividual(a, b) {
      return (
        approxEqual(a.totalSectorPoints, b.totalSectorPoints) &&
        a.totalWeight === b.totalWeight &&
        a.bestRoundWeight === b.bestRoundWeight
      );
    }

    const regularClassified = allIndividual
      .filter(function (row) { return row.status === 'classified' && !row.isSingleRoundReserve; })
      .sort(compareIndividual);

    const singleRoundReserves = allIndividual
      .filter(function (row) { return row.status === 'classified' && row.isSingleRoundReserve; })
      .sort(compareIndividual);

    const nklList = allIndividual
      .filter(function (row) { return row.status === 'nkl'; })
      .sort(function (a, b) {
        if (!approxEqual(a.totalSectorPoints, b.totalSectorPoints)) {
          return a.totalSectorPoints - b.totalSectorPoints;
        }
        return a.fullName.localeCompare(b.fullName, 'pl');
      });

    assignExAequoRanks(regularClassified, 1, equalIndividual);
    assignExAequoRanks(singleRoundReserves, regularClassified.length + 1, equalIndividual);

    const individual = regularClassified.concat(singleRoundReserves, nklList);

    // Klasyfikacja drużynowa łączna (ZOSW XII.21-23)
    const teams = (competition && Array.isArray(competition.teams)) ? competition.teams : [];
    const teamStandings = [];

    for (let i = 0; i < teams.length; i++) {
      const team = teams[i];
      if (!team || !team.id) continue;

      let totalSectorPoints = 0;
      let totalWeight = 0;
      let bestRoundWeight = 0;
      const roundsDetail = {};

      for (let rIdx = 0; rIdx < roundsCalculated.length; rIdx++) {
        const r = roundsCalculated[rIdx];
        const rs = roundStandingsMap[r];
        const tr = rs.teamRound.find(function (t) { return t.teamId === team.id; });
        if (tr) {
          totalSectorPoints += tr.totalSectorPoints;
          totalWeight += tr.totalWeight;
          if (tr.totalWeight > bestRoundWeight) {
            bestRoundWeight = tr.totalWeight;
          }
          roundsDetail[r] = {
            round: r,
            rank: tr.rank,
            totalSectorPoints: tr.totalSectorPoints,
            totalWeight: tr.totalWeight,
            missingSlots: tr.missingSlots,
            missingPenaltyPoints: tr.missingPenaltyPoints
          };
        }
      }

      teamStandings.push({
        teamId: team.id,
        teamName: team.name || team.id,
        club: team.club || '',
        rank: 0,
        exAequo: false,
        totalSectorPoints: totalSectorPoints,
        totalWeight: totalWeight,
        bestRoundWeight: bestRoundWeight,
        rounds: roundsDetail
      });
    }

    // ZOSW XII.21: suma pkt sektorowych (rosnąco) -> suma wag (malejąco) -> największa waga drużyny w dowolnej turze (malejąco)
    teamStandings.sort(function (a, b) {
      if (!approxEqual(a.totalSectorPoints, b.totalSectorPoints)) {
        return a.totalSectorPoints - b.totalSectorPoints;
      }
      if (b.totalWeight !== a.totalWeight) {
        return b.totalWeight - a.totalWeight;
      }
      if (b.bestRoundWeight !== a.bestRoundWeight) {
        return b.bestRoundWeight - a.bestRoundWeight;
      }
      return a.teamName.localeCompare(b.teamName, 'pl');
    });

    assignExAequoRanks(teamStandings, 1, function (a, b) {
      return (
        approxEqual(a.totalSectorPoints, b.totalSectorPoints) &&
        a.totalWeight === b.totalWeight &&
        a.bestRoundWeight === b.bestRoundWeight
      );
    });

    return {
      roundsCalculated: roundsCalculated,
      individual: individual,
      team: teamStandings
    };
  }

  // ---------------------------------------------------------------------------
  // Eksport API
  // ---------------------------------------------------------------------------

  ZOSW.Scoring = {
    calculateNetWeight: calculateNetWeight,
    calculateRoundStandings: calculateRoundStandings,
    calculateOverallStandings: calculateOverallStandings
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ZOSW.Scoring;
  }
})(typeof window !== 'undefined' ? window : globalThis);
