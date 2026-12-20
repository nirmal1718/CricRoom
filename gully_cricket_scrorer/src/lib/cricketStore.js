// LocalStorage-backed Cricket Management Store (Teams, Players, Match History, Active Match)

const KEYS = {
  TEAMS: 'cric_mgmt_teams_v1',
  MATCHES: 'cric_mgmt_matches_v1',
  ACTIVE_MATCH: 'cric_mgmt_active_match_v1',
  TOURNAMENTS: 'cric_mgmt_tournaments_v1',
};

export const DEFAULT_TEAMS = [
  {
    id: 'team-mumbai',
    name: 'Mumbai Strikers',
    shortName: 'MUM',
    color: '#2563eb',
    players: [
      { id: 'p-m1', name: 'Rohit Sharma', role: 'Batsman', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 45, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-m2', name: 'Ishan Kishan', role: 'Wicket-Keeper', battingStyle: 'Left-Hand', bowlingStyle: 'None', jersey: 32, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-m3', name: 'Suryakumar Yadav', role: 'Batsman', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 63, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-m4', name: 'Tilak Varma', role: 'Batsman', battingStyle: 'Left-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 9, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-m5', name: 'Hardik Pandya', role: 'All-Rounder', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Fast', jersey: 33, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-m6', name: 'Tim David', role: 'Batsman', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 16, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-m7', name: 'Jasprit Bumrah', role: 'Bowler', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Fast', jersey: 93, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-m8', name: 'Piyush Chawla', role: 'Bowler', battingStyle: 'Left-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 11, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
    ],
  },
  {
    id: 'team-chennai',
    name: 'Chennai Kings',
    shortName: 'CHE',
    color: '#eab308',
    players: [
      { id: 'p-c1', name: 'Ruturaj Gaikwad', role: 'Batsman', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 31, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-c2', name: 'Devon Conway', role: 'Batsman', battingStyle: 'Left-Hand', bowlingStyle: 'None', jersey: 88, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-c3', name: 'Shivam Dube', role: 'All-Rounder', battingStyle: 'Left-Hand', bowlingStyle: 'Right-Arm Fast', jersey: 25, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-c4', name: 'Ravindra Jadeja', role: 'All-Rounder', battingStyle: 'Left-Hand', bowlingStyle: 'Left-Arm Spin', jersey: 8, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-c5', name: 'MS Dhoni', role: 'Wicket-Keeper', battingStyle: 'Right-Hand', bowlingStyle: 'None', jersey: 7, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-c6', name: 'Deepak Chahar', role: 'Bowler', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Fast', jersey: 90, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-c7', name: 'Matheesha Pathirana', role: 'Bowler', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Fast', jersey: 99, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-c8', name: 'Maheesh Theekshana', role: 'Bowler', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 61, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
    ],
  },
  {
    id: 'team-bangalore',
    name: 'Bangalore Challengers',
    shortName: 'BLR',
    color: '#dc2626',
    players: [
      { id: 'p-b1', name: 'Virat Kohli', role: 'Batsman', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Fast', jersey: 18, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-b2', name: 'Faf du Plessis', role: 'Batsman', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 13, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-b3', name: 'Glenn Maxwell', role: 'All-Rounder', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 32, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-b4', name: 'Rajat Patidar', role: 'Batsman', battingStyle: 'Right-Hand', bowlingStyle: 'None', jersey: 97, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-b5', name: 'Dinesh Karthik', role: 'Wicket-Keeper', battingStyle: 'Right-Hand', bowlingStyle: 'None', jersey: 19, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-b6', name: 'Mohammed Siraj', role: 'Bowler', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Fast', jersey: 73, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
    ],
  },
  {
    id: 'team-delhi',
    name: 'Delhi Capitals',
    shortName: 'DEL',
    color: '#0284c7',
    players: [
      { id: 'p-d1', name: 'David Warner', role: 'Batsman', battingStyle: 'Left-Hand', bowlingStyle: 'Right-Arm Spin', jersey: 31, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-d2', name: 'Prithvi Shaw', role: 'Batsman', battingStyle: 'Right-Hand', bowlingStyle: 'None', jersey: 100, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-d3', name: 'Rishabh Pant', role: 'Wicket-Keeper', battingStyle: 'Left-Hand', bowlingStyle: 'None', jersey: 17, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-d4', name: 'Axar Patel', role: 'All-Rounder', battingStyle: 'Left-Hand', bowlingStyle: 'Left-Arm Spin', jersey: 20, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-d5', name: 'Kuldeep Yadav', role: 'Bowler', battingStyle: 'Left-Hand', bowlingStyle: 'Left-Arm Spin', jersey: 23, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
      { id: 'p-d6', name: 'Anrich Nortje', role: 'Bowler', battingStyle: 'Right-Hand', bowlingStyle: 'Right-Arm Fast', jersey: 2, stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 } },
    ],
  },
];

export function getTeams() {
  if (typeof window === 'undefined') return DEFAULT_TEAMS;
  try {
    const raw = localStorage.getItem(KEYS.TEAMS);
    if (!raw) {
      localStorage.setItem(KEYS.TEAMS, JSON.stringify(DEFAULT_TEAMS));
      return DEFAULT_TEAMS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_TEAMS;
  }
}

export function saveTeams(teams) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.TEAMS, JSON.stringify(teams));
}

export function getMatchHistory() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEYS.MATCHES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveMatchToHistory(matchSummary) {
  if (typeof window === 'undefined') return;
  const history = getMatchHistory();
  const updated = [matchSummary, ...history.filter((m) => m.id !== matchSummary.id)].slice(0, 50);
  localStorage.setItem(KEYS.MATCHES, JSON.stringify(updated));
}

export function clearMatchHistory() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(KEYS.MATCHES);
  localStorage.removeItem(KEYS.TOURNAMENTS);
}

export function getTournaments() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEYS.TOURNAMENTS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveTournament(name, teamNames, schedule = null) {
  if (typeof window === 'undefined' || !name) return;
  const list = getTournaments();
  const cleanName = name.trim();
  const existingIdx = list.findIndex((t) => t.name === cleanName);
  const existing = existingIdx >= 0 ? list[existingIdx] : {};
  const entry = {
    name: cleanName,
    teams: teamNames || existing.teams || [],
    schedule: schedule !== null ? schedule : existing.schedule || [],
    nextMatchIndex: schedule !== null ? 0 : existing.nextMatchIndex || 0,
  };
  if (existingIdx >= 0) {
    list[existingIdx] = entry;
  } else {
    list.unshift(entry);
  }
  localStorage.setItem(KEYS.TOURNAMENTS, JSON.stringify(list));
}

export function getNextTournamentMatch(name) {
  if (typeof window === 'undefined' || !name) return null;
  const list = getTournaments();
  const t = list.find((x) => x.name === name.trim());
  if (!t || !t.schedule || t.schedule.length === 0) return null;
  const nextIdx = (t.nextMatchIndex || 0) + 1;
  if (nextIdx >= t.schedule.length) return null;
  t.nextMatchIndex = nextIdx;
  localStorage.setItem(KEYS.TOURNAMENTS, JSON.stringify(list));
  return {
    tournamentName: t.name,
    teams: t.teams,
    schedule: t.schedule,
    match: t.schedule[nextIdx],
  };
}

export function getActiveMatch() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEYS.ACTIVE_MATCH);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveActiveMatch(match) {
  if (typeof window === 'undefined') return;
  if (!match) {
    localStorage.removeItem(KEYS.ACTIVE_MATCH);
    return;
  }
  localStorage.setItem(KEYS.ACTIVE_MATCH, JSON.stringify(match));
}

export function updatePlayerStatsFromMatch(match) {
  if (!match || !match.innings) return;
  const teams = getTeams();
  const playedIds = new Set();

  match.innings.forEach((inn) => {
    inn.battingCard.forEach((b) => {
      teams.forEach((t) => {
        const p = t.players.find((pl) => pl.name === b.name);
        if (p) {
          if (!playedIds.has(p.id)) {
            p.stats.matches += 1;
            playedIds.add(p.id);
          }
          p.stats.runs += b.runs;
          p.stats.balls += b.balls;
          p.stats.fours += b.fours;
          p.stats.sixes += b.sixes;
        }
      });
    });

    inn.bowlingCard.forEach((bw) => {
      teams.forEach((t) => {
        const p = t.players.find((pl) => pl.name === bw.name);
        if (p) {
          if (!playedIds.has(p.id)) {
            p.stats.matches += 1;
            playedIds.add(p.id);
          }
          p.stats.wickets += bw.wickets;
          p.stats.ballsBowled += bw.balls;
          p.stats.runsConceded += bw.runs;
        }
      });
    });
  });

  saveTeams(teams);
}
