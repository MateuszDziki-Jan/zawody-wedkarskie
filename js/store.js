(function (global) {
  'use strict';

  var ZOSW = (global.ZOSW = global.ZOSW || {});
  var STORAGE_KEY = 'zosw_splawik_v1';
  var memoryFallback = null;

  /**
   * Oficjalne kategorie wiekowe i limity sprzętowo-regulaminowe
   * wg ZOSW Część 3 (12.09.2026): Rozdz. I pkt 5-7, VI pkt 4, VII pkt 7 & 15, VIII pkt 13, 23, 24, 28.
   */
  var CATEGORIES = {
    seniorzy: {
      id: 'seniorzy',
      name: 'Seniorzy',
      label: 'Seniorzy',
      ageDesc: 'mężczyźni od 26 do 54 lat',
      ageDescription: 'mężczyźni od 26 do 54 lat',
      minAge: 26,
      maxAge: 54,
      maxRod: '13,0 m',
      maxRodMeters: 13.0,
      groundbait: '20 l',
      maxGroundbaitLiters: 20,
      maxAnimalBaitLiters: 2.5,
      duration: '4 godz.',
      roundDurationHours: 4,
      minRoundDurationHours: 2,
      firstSignalMinutesBefore: 120,
      trainingDays: 2
    },
    kobiety: {
      id: 'kobiety',
      name: 'Kobiety',
      label: 'Kobiety',
      ageDesc: 'od 16 lat',
      ageDescription: 'od 16 lat',
      minAge: 16,
      maxAge: null,
      maxRod: '11,5 m',
      maxRodMeters: 11.5,
      groundbait: '20 l',
      maxGroundbaitLiters: 20,
      maxAnimalBaitLiters: 2.5,
      duration: '4 godz.',
      roundDurationHours: 4,
      minRoundDurationHours: 2,
      firstSignalMinutesBefore: 120,
      trainingDays: 2
    },
    u25: {
      id: 'u25',
      name: 'Młodzież U25',
      label: 'Młodzież U25',
      ageDesc: 'od 21 do 25 lat',
      ageDescription: 'od 21 do 25 lat',
      minAge: 21,
      maxAge: 25,
      maxRod: '13,0 m',
      maxRodMeters: 13.0,
      groundbait: '20 l',
      maxGroundbaitLiters: 20,
      maxAnimalBaitLiters: 2.5,
      duration: '4 godz.',
      roundDurationHours: 4,
      minRoundDurationHours: 2,
      firstSignalMinutesBefore: 120,
      trainingDays: 1
    },
    u20: {
      id: 'u20',
      name: 'Juniorzy U20',
      label: 'Juniorzy U20',
      ageDesc: 'od 16 do 20 lat',
      ageDescription: 'od 16 do 20 lat',
      minAge: 16,
      maxAge: 20,
      maxRod: '11,5 m',
      maxRodMeters: 11.5,
      groundbait: '20 l',
      maxGroundbaitLiters: 20,
      maxAnimalBaitLiters: 2.5,
      duration: '4 godz.',
      roundDurationHours: 4,
      minRoundDurationHours: 2,
      firstSignalMinutesBefore: 120,
      trainingDays: 1
    },
    u15: {
      id: 'u15',
      name: 'Kadeci U15',
      label: 'Kadeci U15',
      ageDesc: 'do 15 lat',
      ageDescription: 'do 15 lat',
      minAge: null,
      maxAge: 15,
      maxRod: '10,0 m',
      maxRodMeters: 10.0,
      groundbait: '15 l',
      maxGroundbaitLiters: 15,
      maxAnimalBaitLiters: 2.5,
      duration: '3 godz.',
      roundDurationHours: 3,
      minRoundDurationHours: 1.5,
      firstSignalMinutesBefore: 120,
      trainingDays: 1
    },
    seniorzy55: {
      id: 'seniorzy55',
      name: 'Seniorzy 55+',
      label: 'Seniorzy 55+',
      ageDesc: 'od 55 do 64 lat',
      ageDescription: 'od 55 do 64 lat',
      minAge: 55,
      maxAge: 64,
      maxRod: '11,5 m',
      maxRodMeters: 11.5,
      groundbait: '20 l',
      maxGroundbaitLiters: 20,
      maxAnimalBaitLiters: 2.5,
      duration: '4 godz.',
      roundDurationHours: 4,
      minRoundDurationHours: 2,
      firstSignalMinutesBefore: 180,
      trainingDays: 2
    },
    seniorzy65: {
      id: 'seniorzy65',
      name: 'Seniorzy 65+',
      label: 'Seniorzy 65+',
      ageDesc: '65 lat i powyżej',
      ageDescription: '65 lat i powyżej',
      minAge: 65,
      maxAge: null,
      maxRod: '11,5 m',
      maxRodMeters: 11.5,
      groundbait: '20 l',
      maxGroundbaitLiters: 20,
      maxAnimalBaitLiters: 2.5,
      duration: '4 godz.',
      roundDurationHours: 4,
      minRoundDurationHours: 2,
      firstSignalMinutesBefore: 180,
      trainingDays: 2
    }
  };

  function uid(prefix) {
    var p = prefix || 'id';
    var ts = Date.now().toString(36);
    var rnd = Math.random().toString(36).slice(2, 8);
    return p + '_' + ts + '_' + rnd;
  }

  function sectorLetter(index) {
    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (index < alphabet.length) {
      return alphabet.charAt(index);
    }
    var first = Math.floor(index / alphabet.length) - 1;
    var second = index % alphabet.length;
    return alphabet.charAt(first) + alphabet.charAt(second);
  }

  function validateAgeForCategory(birthYear, startYear, category) {
    if (birthYear === null || birthYear === undefined || String(birthYear).trim() === '') {
      return {
        ok: true,
        age: null,
        message: 'Nie podano roku urodzenia (zalecane wpisanie w celu weryfikacji wg ZOSW I.6).'
      };
    }

    var bYear = parseInt(birthYear, 10);
    var sYear = parseInt(startYear, 10);
    if (isNaN(sYear) || sYear < 1950 || sYear > 2150) {
      sYear = new Date().getFullYear();
    }
    if (isNaN(bYear) || bYear < 1900 || bYear > sYear) {
      return {
        ok: false,
        age: null,
        message: 'Nieprawidłowy rok urodzenia.'
      };
    }

    var age = sYear - bYear;
    var cat = CATEGORIES[category] ? category : 'seniorzy';

    if (age < 5 || age > 110) {
      return {
        ok: false,
        age: age,
        message: 'Wyliczony wiek (' + age + ' lat) wykracza poza realistyczny zakres.'
      };
    }

    switch (cat) {
      case 'u15':
        if (age <= 15) {
          return {
            ok: true,
            age: age,
            message: 'Wiek ' + age + ' lat — zgodny z kategorią Kadeci U15 (do 15 lat).'
          };
        }
        return {
          ok: false,
          age: age,
          message:
            'Wiek ' +
            age +
            ' lat przekracza limit kategorii Kadeci U15 (maks. 15 lat; ZOSW XIII.10a grozi dyskwalifikacją).'
        };

      case 'u20':
        if (age >= 16 && age <= 20) {
          return {
            ok: true,
            age: age,
            message: 'Wiek ' + age + ' lat — zgodny z kategorią Juniorzy U20 (16–20 lat).'
          };
        }
        if (age <= 15) {
          return {
            ok: true,
            age: age,
            message:
              'Wiek ' +
              age +
              ' lat (Kadet U15) — dopuszczony do startu w kategorii Juniorzy U20 na mocy ZOSW I.7a.'
          };
        }
        return {
          ok: false,
          age: age,
          message:
            'Wiek ' +
            age +
            ' lat przekracza limit kategorii Juniorzy U20 (16–20 lat; ZOSW XIII.10a).'
        };

      case 'u25':
        if (age >= 21 && age <= 25) {
          return {
            ok: true,
            age: age,
            message: 'Wiek ' + age + ' lat — zgodny z kategorią Młodzież U25 (21–25 lat).'
          };
        }
        if (age >= 16 && age <= 20) {
          return {
            ok: true,
            age: age,
            message:
              'Wiek ' +
              age +
              ' lat (Junior U20) — dopuszczony do startu w kategorii Młodzież U25 na mocy ZOSW I.7b.'
          };
        }
        if (age > 25) {
          return {
            ok: false,
            age: age,
            message:
              'Wiek ' +
              age +
              ' lat przekracza limit kategorii Młodzież U25 (21–25 lat; z wyjątkiem kobiet uprawnionych wg ZOSW I.7d).'
          };
        }
        return {
          ok: false,
          age: age,
          message:
            'Wiek ' +
            age +
            ' lat (Kadet U15) — poniżej progu kategorii Młodzież U25 (ZOSW I.7a zezwala kadetom na start w U20).'
        };

      case 'kobiety':
        if (age >= 16) {
          return {
            ok: true,
            age: age,
            message: 'Wiek ' + age + ' lat — zgodny z kategorią Kobiety (od 16 lat).'
          };
        }
        return {
          ok: false,
          age: age,
          message:
            'Wiek ' +
            age +
            ' lat — kategoria Kobiety wymaga wieku co najmniej 16 lat (ZOSW I.5d).'
        };

      case 'seniorzy':
        if (age >= 26 && age <= 54) {
          return {
            ok: true,
            age: age,
            message: 'Wiek ' + age + ' lat — zgodny z kategorią Seniorzy (26–54 lat).'
          };
        }
        if (age >= 16 && age <= 25) {
          return {
            ok: true,
            age: age,
            message:
              'Wiek ' +
              age +
              ' lat (U20/U25) — dopuszczony do startu w kategorii Seniorzy na mocy ZOSW I.7c.'
          };
        }
        if (age >= 55) {
          return {
            ok: true,
            age: age,
            message:
              'Wiek ' +
              age +
              ' lat (Senior 55+/65+) — dopuszczony do startu w kategorii Seniorzy na mocy ZOSW I.7f.'
          };
        }
        return {
          ok: false,
          age: age,
          message:
            'Wiek ' +
            age +
            ' lat (Kadet U15) — brak uprawnień do startu w kategorii Seniorzy (wymagane min. 16 lat wg ZOSW I.7).'
        };

      case 'seniorzy55':
        if (age >= 55 && age <= 64) {
          return {
            ok: true,
            age: age,
            message: 'Wiek ' + age + ' lat — zgodny z kategorią Seniorzy 55+ (55–64 lat).'
          };
        }
        if (age < 55) {
          return {
            ok: false,
            age: age,
            message:
              'Wiek ' +
              age +
              ' lat — kategoria Seniorzy 55+ wymaga wieku od 55 lat (ZOSW I.5b, XIII.10a).'
          };
        }
        return {
          ok: false,
          age: age,
          message:
            'Wiek ' +
            age +
            ' lat — zawodnik spełnia kryterium kategorii Seniorzy 65+ (ZOSW I.5a; w Seniorach może startować wg I.7f).'
        };

      case 'seniorzy65':
        if (age >= 65) {
          return {
            ok: true,
            age: age,
            message: 'Wiek ' + age + ' lat — zgodny z kategorią Seniorzy 65+ (65 lat i powyżej).'
          };
        }
        return {
          ok: false,
          age: age,
          message:
            'Wiek ' +
            age +
            ' lat — kategoria Seniorzy 65+ wymaga wieku 65 lat i powyżej (ZOSW I.5a, XIII.10a).'
        };

      default:
        return { ok: true, age: age, message: 'Wiek ' + age + ' lat.' };
    }
  }

  function normalizeSectors(sectorsArray) {
    var list = Array.isArray(sectorsArray) && sectorsArray.length > 0
      ? sectorsArray
      : [
          { letter: 'A', pegsCount: 8, neutralZoneAfter: false },
          { letter: 'B', pegsCount: 8, neutralZoneAfter: false },
          { letter: 'C', pegsCount: 8, neutralZoneAfter: false }
        ];

    return list.map(function (sec, idx) {
      var pegsCount = parseInt(sec && sec.pegsCount, 10);
      if (isNaN(pegsCount) || pegsCount < 1) {
        pegsCount = 1;
      }
      if (pegsCount > 200) {
        pegsCount = 200;
      }
      var isLast = idx === list.length - 1;
      return {
        letter: sectorLetter(idx),
        pegsCount: pegsCount,
        neutralZoneAfter: isLast ? false : Boolean(sec && sec.neutralZoneAfter)
      };
    });
  }

  function normalizeExtraPrivileged(extraPrivilegedPegs, sectors) {
    var totalPegs = sectors.reduce(function (sum, s) {
      return sum + s.pegsCount;
    }, 0);
    if (!Array.isArray(extraPrivilegedPegs)) {
      return [];
    }
    var seen = {};
    var out = [];
    for (var i = 0; i < extraPrivilegedPegs.length; i++) {
      var peg = parseInt(extraPrivilegedPegs[i], 10);
      if (!isNaN(peg) && peg >= 1 && peg <= totalPegs && !seen[peg]) {
        seen[peg] = true;
        out.push(peg);
      }
    }
    out.sort(function (a, b) {
      return a - b;
    });
    return out;
  }

  function normalizeTeam(t) {
    return {
      id: (t && t.id) || uid('team'),
      name: String((t && t.name) || '').trim() || 'Drużyna bez nazwy',
      club: String((t && t.club) || '').trim(),
      captain: String((t && t.captain) || '').trim()
    };
  }

  function normalizeParticipant(p) {
    var rawYear = p && p.birthYear;
    var birthYear = null;
    if (rawYear !== null && rawYear !== undefined && String(rawYear).trim() !== '') {
      var parsed = parseInt(rawYear, 10);
      if (!isNaN(parsed)) {
        birthYear = parsed;
      }
    }
    return {
      id: (p && p.id) || uid('p'),
      firstName: String((p && p.firstName) || '').trim(),
      lastName: String((p && p.lastName) || '').trim(),
      birthYear: birthYear,
      cardNumber: String((p && p.cardNumber) || '').trim(),
      club: String((p && p.club) || '').trim(),
      teamId: p && p.teamId ? String(p.teamId) : null,
      isReserve: Boolean(p && p.isReserve),
      confirmed: p && p.confirmed !== undefined ? Boolean(p.confirmed) : true,
      active: p && p.active !== undefined ? Boolean(p.active) : true
    };
  }

  function normalizeCompetition(data) {
    var d = data || {};
    var today = new Date().toISOString().slice(0, 10);
    var sectors = normalizeSectors(d.sectors);
    var roundsCount = parseInt(d.roundsCount, 10);
    if (isNaN(roundsCount) || roundsCount < 1) {
      roundsCount = 2;
    }
    if (roundsCount > 3) {
      roundsCount = 3;
    }

    var teams = Array.isArray(d.teams) ? d.teams.map(normalizeTeam) : [];
    var teamIdMap = {};
    for (var i = 0; i < teams.length; i++) {
      teamIdMap[teams[i].id] = true;
    }

    var participants = Array.isArray(d.participants)
      ? d.participants.map(function (p) {
          var np = normalizeParticipant(p);
          if (np.teamId && !teamIdMap[np.teamId]) {
            np.teamId = null;
          }
          return np;
        })
      : [];

    var training = d.training && typeof d.training === 'object' ? d.training : {};
    var draws = d.draws && typeof d.draws === 'object' ? d.draws : {};
    var results = d.results && typeof d.results === 'object' ? d.results : {};

    return {
      id: d.id || uid('comp'),
      name: String(d.name || 'Nowe zawody spławikowe').trim(),
      date: String(d.date || today).trim(),
      endDate: String(d.endDate || d.date || today).trim(),
      location: String(d.location || '').trim(),
      organizer: String(d.organizer || 'Polski Związek Wędkarski').trim(),
      district: String(d.district || '').trim(),
      category: CATEGORIES[d.category] ? d.category : 'seniorzy',
      roundsCount: roundsCount,
      useSubsectors: Boolean(d.useSubsectors),
      ignoreTeamPrivileged: Boolean(d.ignoreTeamPrivileged),
      avoidSameSector: Boolean(d.avoidSameSector),
      forbidSamePeg: d.forbidSamePeg !== undefined ? Boolean(d.forbidSamePeg) : true,
      sectors: sectors,
      extraPrivilegedPegs: normalizeExtraPrivileged(d.extraPrivilegedPegs, sectors),
      teams: teams,
      participants: participants,
      training: {
        day1: training.day1 || null,
        day2: training.day2 || null
      },
      draws: {
        '1': draws['1'] || null,
        '2': draws['2'] || null,
        '3': draws['3'] || null
      },
      results: {
        '1': results['1'] && typeof results['1'] === 'object' ? results['1'] : {},
        '2': results['2'] && typeof results['2'] === 'object' ? results['2'] : {},
        '3': results['3'] && typeof results['3'] === 'object' ? results['3'] : {}
      },
      substitutions: Array.isArray(d.substitutions) ? d.substitutions : []
    };
  }

  function normalizeState(raw) {
    var base = raw && typeof raw === 'object' ? raw : {};
    var competitions = Array.isArray(base.competitions)
      ? base.competitions.map(normalizeCompetition)
      : [];
    var activeId = base.activeCompetitionId || null;
    var hasActive = competitions.some(function (c) {
      return c.id === activeId;
    });
    if (!hasActive) {
      activeId = competitions.length > 0 ? competitions[0].id : null;
    }
    return {
      version: 1,
      activeCompetitionId: activeId,
      competitions: competitions
    };
  }

  function loadState() {
    var rawText = null;
    try {
      if (global.localStorage) {
        rawText = global.localStorage.getItem(STORAGE_KEY);
      }
    } catch (e) {
      rawText = memoryFallback;
    }

    if (!rawText && memoryFallback) {
      rawText = memoryFallback;
    }

    if (!rawText) {
      return {
        version: 1,
        activeCompetitionId: null,
        competitions: []
      };
    }

    try {
      var parsed = JSON.parse(rawText);
      return normalizeState(parsed);
    } catch (e) {
      return {
        version: 1,
        activeCompetitionId: null,
        competitions: []
      };
    }
  }

  function saveState(state) {
    var normalized = normalizeState(state);
    var serialized = JSON.stringify(normalized);
    memoryFallback = serialized;
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, serialized);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function findCompetition(state, compId) {
    if (!state || !Array.isArray(state.competitions)) {
      return null;
    }
    for (var i = 0; i < state.competitions.length; i++) {
      if (state.competitions[i].id === compId) {
        return state.competitions[i];
      }
    }
    return null;
  }

  function getActiveCompetition(state) {
    if (!state || !Array.isArray(state.competitions) || state.competitions.length === 0) {
      return null;
    }
    if (state.activeCompetitionId) {
      var found = findCompetition(state, state.activeCompetitionId);
      if (found) {
        return found;
      }
    }
    return state.competitions[0] || null;
  }

  function createCompetition(state, data) {
    if (!Array.isArray(state.competitions)) {
      state.competitions = [];
    }
    var comp = normalizeCompetition(data);
    state.competitions.push(comp);
    state.activeCompetitionId = comp.id;
    saveState(state);
    return comp;
  }

  function updateCompetition(state, id, patch) {
    var comp = findCompetition(state, id);
    if (!comp || !patch || typeof patch !== 'object') {
      return null;
    }

    var scalarKeys = [
      'name',
      'date',
      'endDate',
      'location',
      'organizer',
      'district',
      'category',
      'roundsCount',
      'useSubsectors',
      'ignoreTeamPrivileged',
      'avoidSameSector',
      'forbidSamePeg'
    ];
    for (var i = 0; i < scalarKeys.length; i++) {
      var k = scalarKeys[i];
      if (Object.prototype.hasOwnProperty.call(patch, k)) {
        comp[k] = patch[k];
      }
    }

    if (patch.category && !CATEGORIES[patch.category]) {
      comp.category = 'seniorzy';
    }
    if (patch.roundsCount !== undefined) {
      var rc = parseInt(patch.roundsCount, 10);
      comp.roundsCount = isNaN(rc) ? 2 : Math.max(1, Math.min(3, rc));
    }
    if (Array.isArray(patch.sectors)) {
      comp.sectors = normalizeSectors(patch.sectors);
      comp.extraPrivilegedPegs = normalizeExtraPrivileged(
        patch.extraPrivilegedPegs !== undefined ? patch.extraPrivilegedPegs : comp.extraPrivilegedPegs,
        comp.sectors
      );
    } else if (Array.isArray(patch.extraPrivilegedPegs)) {
      comp.extraPrivilegedPegs = normalizeExtraPrivileged(patch.extraPrivilegedPegs, comp.sectors);
    }
    if (patch.training && typeof patch.training === 'object') {
      comp.training = {
        day1: patch.training.day1 !== undefined ? patch.training.day1 : comp.training.day1,
        day2: patch.training.day2 !== undefined ? patch.training.day2 : comp.training.day2
      };
    }
    if (patch.draws && typeof patch.draws === 'object') {
      comp.draws = {
        '1': patch.draws['1'] !== undefined ? patch.draws['1'] : comp.draws['1'],
        '2': patch.draws['2'] !== undefined ? patch.draws['2'] : comp.draws['2'],
        '3': patch.draws['3'] !== undefined ? patch.draws['3'] : comp.draws['3']
      };
    }
    if (patch.results && typeof patch.results === 'object') {
      comp.results = {
        '1': patch.results['1'] !== undefined ? patch.results['1'] : comp.results['1'],
        '2': patch.results['2'] !== undefined ? patch.results['2'] : comp.results['2'],
        '3': patch.results['3'] !== undefined ? patch.results['3'] : comp.results['3']
      };
    }
    if (Array.isArray(patch.substitutions)) {
      comp.substitutions = patch.substitutions;
    }

    saveState(state);
    return comp;
  }

  function deleteCompetition(state, id) {
    if (!state || !Array.isArray(state.competitions)) {
      return false;
    }
    var idx = -1;
    for (var i = 0; i < state.competitions.length; i++) {
      if (state.competitions[i].id === id) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      return false;
    }
    state.competitions.splice(idx, 1);
    if (state.activeCompetitionId === id) {
      state.activeCompetitionId = state.competitions.length > 0 ? state.competitions[0].id : null;
    }
    saveState(state);
    return true;
  }

  function addTeam(state, compId, data) {
    var comp = findCompetition(state, compId);
    if (!comp) {
      return null;
    }
    var team = normalizeTeam(data);
    comp.teams.push(team);
    saveState(state);
    return team;
  }

  function updateTeam(state, compId, teamId, patch) {
    var comp = findCompetition(state, compId);
    if (!comp || !patch) {
      return null;
    }
    for (var i = 0; i < comp.teams.length; i++) {
      if (comp.teams[i].id === teamId) {
        if (patch.name !== undefined) {
          comp.teams[i].name = String(patch.name).trim() || comp.teams[i].name;
        }
        if (patch.club !== undefined) {
          comp.teams[i].club = String(patch.club).trim();
        }
        if (patch.captain !== undefined) {
          comp.teams[i].captain = String(patch.captain).trim();
        }
        saveState(state);
        return comp.teams[i];
      }
    }
    return null;
  }

  function deleteTeam(state, compId, teamId) {
    var comp = findCompetition(state, compId);
    if (!comp) {
      return false;
    }
    var idx = -1;
    for (var i = 0; i < comp.teams.length; i++) {
      if (comp.teams[i].id === teamId) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      return false;
    }
    comp.teams.splice(idx, 1);
    for (var j = 0; j < comp.participants.length; j++) {
      if (comp.participants[j].teamId === teamId) {
        comp.participants[j].teamId = null;
      }
    }
    saveState(state);
    return true;
  }

  function addParticipant(state, compId, data) {
    var comp = findCompetition(state, compId);
    if (!comp) {
      return null;
    }
    var participant = normalizeParticipant(data);
    comp.participants.push(participant);
    saveState(state);
    return participant;
  }

  function updateParticipant(state, compId, participantId, patch) {
    var comp = findCompetition(state, compId);
    if (!comp || !patch) {
      return null;
    }
    for (var i = 0; i < comp.participants.length; i++) {
      if (comp.participants[i].id === participantId) {
        var p = comp.participants[i];
        if (patch.firstName !== undefined) p.firstName = String(patch.firstName).trim();
        if (patch.lastName !== undefined) p.lastName = String(patch.lastName).trim();
        if (patch.birthYear !== undefined) {
          if (patch.birthYear === null || String(patch.birthYear).trim() === '') {
            p.birthYear = null;
          } else {
            var y = parseInt(patch.birthYear, 10);
            p.birthYear = isNaN(y) ? null : y;
          }
        }
        if (patch.cardNumber !== undefined) p.cardNumber = String(patch.cardNumber).trim();
        if (patch.club !== undefined) p.club = String(patch.club).trim();
        if (patch.teamId !== undefined) p.teamId = patch.teamId ? String(patch.teamId) : null;
        if (patch.isReserve !== undefined) p.isReserve = Boolean(patch.isReserve);
        if (patch.confirmed !== undefined) p.confirmed = Boolean(patch.confirmed);
        if (patch.active !== undefined) p.active = Boolean(patch.active);
        saveState(state);
        return p;
      }
    }
    return null;
  }

  function unregisterParticipant(state, compId, participantId) {
    return updateParticipant(state, compId, participantId, { active: false });
  }

  function restoreParticipant(state, compId, participantId) {
    return updateParticipant(state, compId, participantId, { active: true });
  }

  function deleteParticipant(state, compId, participantId) {
    var comp = findCompetition(state, compId);
    if (!comp) {
      return false;
    }
    var idx = -1;
    for (var i = 0; i < comp.participants.length; i++) {
      if (comp.participants[i].id === participantId) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      return false;
    }
    comp.participants.splice(idx, 1);
    saveState(state);
    return true;
  }

  function setSectorsConfig(state, compId, sectorsArray, extraPrivilegedPegs) {
    var comp = findCompetition(state, compId);
    if (!comp) {
      return null;
    }
    comp.sectors = normalizeSectors(sectorsArray);
    comp.extraPrivilegedPegs = normalizeExtraPrivileged(
      extraPrivilegedPegs !== undefined ? extraPrivilegedPegs : comp.extraPrivilegedPegs,
      comp.sectors
    );
    saveState(state);
    return comp;
  }

  function splitCsvLine(line, delimiter) {
    var result = [];
    var current = '';
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i);
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < line.length && line.charAt(i + 1) === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          current += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
          result.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
    }
    result.push(current.trim());
    return result;
  }

  function normalizeHeaderToken(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/ą/g, 'a')
      .replace(/ć/g, 'c')
      .replace(/ę/g, 'e')
      .replace(/ł/g, 'l')
      .replace(/ń/g, 'n')
      .replace(/ó/g, 'o')
      .replace(/ś/g, 's')
      .replace(/ź/g, 'z')
      .replace(/ż/g, 'z')
      .replace(/[^a-z0-9]+/g, '');
  }

  function parseBooleanCell(val) {
    var v = normalizeHeaderToken(val);
    return v === 'tak' || v === 'yes' || v === 'true' || v === '1' || v === 'r' || v === 'rezerwowy' || v === 'rez';
  }

  function parseCsvParticipants(csvText) {
    var rows = [];
    var errors = [];
    if (!csvText || typeof csvText !== 'string') {
      return { rows: rows, errors: ['Brak danych CSV do wczytania.'] };
    }

    var cleanText = csvText.replace(/^\uFEFF/, '');
    var rawLines = cleanText.split(/\r?\n/).filter(function (l) {
      return l.trim().length > 0;
    });

    if (rawLines.length === 0) {
      return { rows: rows, errors: ['Plik lub tekst CSV jest pusty.'] };
    }

    var firstLine = rawLines[0];
    var semicolons = (firstLine.match(/;/g) || []).length;
    var commas = (firstLine.match(/,/g) || []).length;
    var delimiter = semicolons >= commas && semicolons > 0 ? ';' : ',';

    var colMap = {
      firstName: 0,
      lastName: 1,
      teamName: 2,
      birthYear: 3,
      cardNumber: 4,
      club: 5,
      isReserve: 6
    };

    var startIdx = 0;
    var firstCells = splitCsvLine(rawLines[0], delimiter);
    var tokens = firstCells.map(normalizeHeaderToken);
    var looksLikeHeader = tokens.some(function (t) {
      return (
        t === 'imie' ||
        t === 'firstname' ||
        t === 'nazwisko' ||
        t === 'lastname' ||
        t === 'druzyna' ||
        t === 'rokurodzenia'
      );
    });

    if (looksLikeHeader) {
      startIdx = 1;
      for (var c = 0; c < tokens.length; c++) {
        var tok = tokens[c];
        if (tok === 'imie' || tok === 'firstname') colMap.firstName = c;
        else if (tok === 'nazwisko' || tok === 'lastname') colMap.lastName = c;
        else if (tok === 'druzyna' || tok === 'team' || tok === 'nazwadruzyny') colMap.teamName = c;
        else if (tok === 'rokurodzenia' || tok === 'rocznik' || tok === 'birthyear') colMap.birthYear = c;
        else if (tok === 'nrlegitymacji' || tok === 'legitymacja' || tok === 'cardnumber' || tok === 'nrkarty') colMap.cardNumber = c;
        else if (tok === 'koloklub' || tok === 'kolo' || tok === 'klub' || tok === 'club') colMap.club = c;
        else if (tok === 'rezerwowy' || tok === 'rezerwa' || tok === 'isreserve' || tok === 'reserve') colMap.isReserve = c;
      }
    }

    for (var i = startIdx; i < rawLines.length; i++) {
      var lineNo = i + 1;
      var cells = splitCsvLine(rawLines[i], delimiter);
      var firstName = String(cells[colMap.firstName] || '').trim();
      var lastName = String(cells[colMap.lastName] || '').trim();
      var teamName = String(cells[colMap.teamName] || '').trim();
      var birthRaw = String(cells[colMap.birthYear] || '').trim();
      var cardNumber = String(cells[colMap.cardNumber] || '').trim();
      var club = String(cells[colMap.club] || '').trim();
      var reserveRaw = String(cells[colMap.isReserve] || '').trim();

      if (!firstName || !lastName) {
        errors.push('Wiersz ' + lineNo + ': wymagane są pola Imię oraz Nazwisko.');
        continue;
      }

      var birthYear = null;
      if (birthRaw !== '') {
        var parsedYear = parseInt(birthRaw, 10);
        if (isNaN(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
          errors.push('Wiersz ' + lineNo + ' (' + firstName + ' ' + lastName + '): nieprawidłowy rok urodzenia „' + birthRaw + '”.');
        } else {
          birthYear = parsedYear;
        }
      }

      var normTeam = normalizeHeaderToken(teamName);
      if (normTeam === 'indywidualny' || normTeam === 'ind' || normTeam === 'brak' || teamName === '-') {
        teamName = '';
      }

      rows.push({
        firstName: firstName,
        lastName: lastName,
        teamName: teamName,
        birthYear: birthYear,
        cardNumber: cardNumber,
        club: club,
        isReserve: parseBooleanCell(reserveRaw)
      });
    }

    return { rows: rows, errors: errors };
  }

  function importParticipants(state, compId, rows) {
    var comp = findCompetition(state, compId);
    if (!comp || !Array.isArray(rows)) {
      return { addedParticipants: 0, addedTeams: 0 };
    }

    var teamByKey = {};
    for (var i = 0; i < comp.teams.length; i++) {
      teamByKey[comp.teams[i].name.trim().toLowerCase()] = comp.teams[i];
    }

    var addedTeams = 0;
    var addedParticipants = 0;

    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      if (!row || !row.firstName || !row.lastName) {
        continue;
      }

      var teamId = null;
      var tName = String(row.teamName || '').trim();
      if (tName) {
        var key = tName.toLowerCase();
        var existingTeam = teamByKey[key];
        if (!existingTeam) {
          existingTeam = normalizeTeam({
            name: tName,
            club: row.club || '',
            captain: ''
          });
          comp.teams.push(existingTeam);
          teamByKey[key] = existingTeam;
          addedTeams++;
        }
        teamId = existingTeam.id;
      }

      comp.participants.push(
        normalizeParticipant({
          firstName: row.firstName,
          lastName: row.lastName,
          birthYear: row.birthYear,
          cardNumber: row.cardNumber,
          club: row.club,
          teamId: teamId,
          isReserve: Boolean(row.isReserve),
          confirmed: true,
          active: true
        })
      );
      addedParticipants++;
    }

    saveState(state);
    return {
      addedParticipants: addedParticipants,
      addedTeams: addedTeams
    };
  }

  function exportBackupJson(state) {
    return JSON.stringify(normalizeState(state), null, 2);
  }

  function importBackupJson(jsonText) {
    if (!jsonText || typeof jsonText !== 'string') {
      return { ok: false, state: null, error: 'Brak zawartości pliku JSON.' };
    }
    var parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      return { ok: false, state: null, error: 'Niepoprawny format JSON: ' + e.message };
    }

    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, state: null, error: 'Plik JSON nie zawiera prawidłowego obiektu stanu.' };
    }

    if (!Array.isArray(parsed.competitions)) {
      return {
        ok: false,
        state: null,
        error: 'Brak wymaganej tablicy "competitions" w pliku kopii zapasowej.'
      };
    }

    for (var i = 0; i < parsed.competitions.length; i++) {
      var c = parsed.competitions[i];
      if (!c || typeof c !== 'object' || !c.name) {
        return {
          ok: false,
          state: null,
          error: 'Nieprawidłowa struktura zawodów na pozycji ' + (i + 1) + '.'
        };
      }
    }

    var normalized = normalizeState(parsed);
    return {
      ok: true,
      state: normalized,
      error: null
    };
  }

  function createDemoCompetition() {
    var year = new Date().getFullYear();
    var startDate = year + '-06-14';
    var endDate = year + '-06-15';

    var teams = [
      { id: 'team_demo_1', name: 'WKS Mazowsze Warszawa', club: 'Koło PZW nr 14 Warszawa', captain: 'Marek Kowalski' },
      { id: 'team_demo_2', name: 'WKS Wisła Płock', club: 'Koło PZW nr 3 Płock', captain: 'Tomasz Zieliński' },
      { id: 'team_demo_3', name: 'WKS Narew Pułtusk', club: 'Koło PZW Pułtusk', captain: 'Piotr Kamiński' },
      { id: 'team_demo_4', name: 'WKS Pilica Warka', club: 'Koło PZW Warka', captain: 'Krzysztof Lewandowski' },
      { id: 'team_demo_5', name: 'WKS Bug Wyszków', club: 'Koło PZW Wyszków', captain: 'Andrzej Szymański' },
      { id: 'team_demo_6', name: 'WKS Zalew Zegrzyński', club: 'Koło PZW Legionowo', captain: 'Michał Woźniak' }
    ];

    var participants = [
      // Drużyna 1 (3 osoby + 1 rezerwowy)
      { id: 'p_demo_01', firstName: 'Marek', lastName: 'Kowalski', birthYear: 1982, cardNumber: 'MZ-10421', club: 'Koło PZW nr 14 Warszawa', teamId: 'team_demo_1', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_02', firstName: 'Paweł', lastName: 'Nowak', birthYear: 1986, cardNumber: 'MZ-10422', club: 'Koło PZW nr 14 Warszawa', teamId: 'team_demo_1', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_03', firstName: 'Łukasz', lastName: 'Wiśniewski', birthYear: 1990, cardNumber: 'MZ-10423', club: 'Koło PZW nr 14 Warszawa', teamId: 'team_demo_1', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_23', firstName: 'Szymon', lastName: 'Kaczmarek', birthYear: 1992, cardNumber: 'MZ-10499', club: 'Koło PZW nr 14 Warszawa', teamId: 'team_demo_1', isReserve: true, confirmed: true, active: true },

      // Drużyna 2 (3 osoby)
      { id: 'p_demo_04', firstName: 'Tomasz', lastName: 'Zieliński', birthYear: 1979, cardNumber: 'MZ-20114', club: 'Koło PZW nr 3 Płock', teamId: 'team_demo_2', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_05', firstName: 'Marcin', lastName: 'Wójcik', birthYear: 1984, cardNumber: 'MZ-20115', club: 'Koło PZW nr 3 Płock', teamId: 'team_demo_2', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_06', firstName: 'Rafał', lastName: 'Kowalczyk', birthYear: 1991, cardNumber: 'MZ-20116', club: 'Koło PZW nr 3 Płock', teamId: 'team_demo_2', isReserve: false, confirmed: true, active: true },

      // Drużyna 3 (3 osoby)
      { id: 'p_demo_07', firstName: 'Piotr', lastName: 'Kamiński', birthYear: 1977, cardNumber: 'MZ-30201', club: 'Koło PZW Pułtusk', teamId: 'team_demo_3', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_08', firstName: 'Grzegorz', lastName: 'Dąbrowski', birthYear: 1985, cardNumber: 'MZ-30202', club: 'Koło PZW Pułtusk', teamId: 'team_demo_3', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_09', firstName: 'Jakub', lastName: 'Kozłowski', birthYear: 1994, cardNumber: 'MZ-30203', club: 'Koło PZW Pułtusk', teamId: 'team_demo_3', isReserve: false, confirmed: true, active: true },

      // Drużyna 4 (3 osoby)
      { id: 'p_demo_10', firstName: 'Krzysztof', lastName: 'Lewandowski', birthYear: 1981, cardNumber: 'MZ-40511', club: 'Koło PZW Warka', teamId: 'team_demo_4', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_11', firstName: 'Adam', lastName: 'Jankowski', birthYear: 1988, cardNumber: 'MZ-40512', club: 'Koło PZW Warka', teamId: 'team_demo_4', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_12', firstName: 'Wojciech', lastName: 'Mazur', birthYear: 1993, cardNumber: 'MZ-40513', club: 'Koło PZW Warka', teamId: 'team_demo_4', isReserve: false, confirmed: true, active: true },

      // Drużyna 5 (3 osoby)
      { id: 'p_demo_13', firstName: 'Andrzej', lastName: 'Szymański', birthYear: 1976, cardNumber: 'MZ-50801', club: 'Koło PZW Wyszków', teamId: 'team_demo_5', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_14', firstName: 'Damian', lastName: 'Kwiatkowski', birthYear: 1987, cardNumber: 'MZ-50802', club: 'Koło PZW Wyszków', teamId: 'team_demo_5', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_15', firstName: 'Mateusz', lastName: 'Krawczyk', birthYear: 1995, cardNumber: 'MZ-50803', club: 'Koło PZW Wyszków', teamId: 'team_demo_5', isReserve: false, confirmed: true, active: true },

      // Drużyna 6 (3 osoby)
      { id: 'p_demo_16', firstName: 'Michał', lastName: 'Woźniak', birthYear: 1980, cardNumber: 'MZ-60910', club: 'Koło PZW Legionowo', teamId: 'team_demo_6', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_17', firstName: 'Bartosz', lastName: 'Piotrowski', birthYear: 1989, cardNumber: 'MZ-60911', club: 'Koło PZW Legionowo', teamId: 'team_demo_6', isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_18', firstName: 'Sebastian', lastName: 'Grabowski', birthYear: 1991, cardNumber: 'MZ-60912', club: 'Koło PZW Legionowo', teamId: 'team_demo_6', isReserve: false, confirmed: true, active: true },

      // 4 zawodników indywidualnych
      { id: 'p_demo_19', firstName: 'Robert', lastName: 'Zając', birthYear: 1983, cardNumber: 'MZ-71001', club: 'Koło PZW Pruszków', teamId: null, isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_20', firstName: 'Dariusz', lastName: 'Pawłowski', birthYear: 1978, cardNumber: 'MZ-71002', club: 'Koło PZW Piaseczno', teamId: null, isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_21', firstName: 'Kamil', lastName: 'Michalski', birthYear: 1996, cardNumber: 'MZ-71003', club: 'Koło PZW Grodzisk Maz.', teamId: null, isReserve: false, confirmed: true, active: true },
      { id: 'p_demo_22', firstName: 'Artur', lastName: 'Król', birthYear: 1984, cardNumber: 'MZ-71004', club: 'Koło PZW Otwock', teamId: null, isReserve: false, confirmed: true, active: true }
    ];

    return normalizeCompetition({
      id: uid('comp_demo'),
      name: 'Mistrzostwa Okręgu PZW — Zawody Spławikowe',
      date: startDate,
      endDate: endDate,
      location: 'Kanał Żerański — Nieporęt',
      organizer: 'Okręgowy Kapitanat Sportowy PZW',
      district: 'Okręg Mazowiecki PZW',
      category: 'seniorzy',
      roundsCount: 2,
      useSubsectors: false,
      ignoreTeamPrivileged: false,
      avoidSameSector: false,
      forbidSamePeg: true,
      sectors: [
        { letter: 'A', pegsCount: 8, neutralZoneAfter: false },
        { letter: 'B', pegsCount: 8, neutralZoneAfter: false },
        { letter: 'C', pegsCount: 8, neutralZoneAfter: false }
      ],
      extraPrivilegedPegs: [],
      teams: teams,
      participants: participants,
      training: { day1: null, day2: null },
      draws: { '1': null, '2': null, '3': null },
      results: { '1': {}, '2': {}, '3': {} },
      substitutions: []
    });
  }

  ZOSW.Store = {
    STORAGE_KEY: STORAGE_KEY,
    CATEGORIES: CATEGORIES,
    uid: uid,
    validateAgeForCategory: validateAgeForCategory,
    loadState: loadState,
    saveState: saveState,
    getActiveCompetition: getActiveCompetition,
    createCompetition: createCompetition,
    updateCompetition: updateCompetition,
    deleteCompetition: deleteCompetition,
    addTeam: addTeam,
    updateTeam: updateTeam,
    deleteTeam: deleteTeam,
    addParticipant: addParticipant,
    updateParticipant: updateParticipant,
    unregisterParticipant: unregisterParticipant,
    restoreParticipant: restoreParticipant,
    deleteParticipant: deleteParticipant,
    setSectorsConfig: setSectorsConfig,
    parseCsvParticipants: parseCsvParticipants,
    importParticipants: importParticipants,
    exportBackupJson: exportBackupJson,
    importBackupJson: importBackupJson,
    createDemoCompetition: createDemoCompetition
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ZOSW.Store;
  }
})(typeof window !== 'undefined' ? window : globalThis);
