'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { getTeams, saveTournament, getMatchHistory, getTournaments } from '@/lib/cricketStore';
import { Coins, Play, MapPin } from 'lucide-react';

const FORMAT_PRESETS = {
  T20: { overs: 20, maxBowler: 4 },
  ODI: { overs: 50, maxBowler: 10 },
  T10: { overs: 10, maxBowler: 2 },
  Custom: { overs: 6, maxBowler: 2 },
};

export default function Startmatch({ onStartMatch, initialTournamentMatch = null, initialMode = 'normal', forceNew = false }) {
  const searchParams = useSearchParams();
  const playoffStage = searchParams.get('playoff');
  const playoffTeamA = searchParams.get('teamA');
  const playoffTeamB = searchParams.get('teamB');
  const [teams, setTeams] = useState([]);
  const [matchMode, setMatchMode] = useState(initialTournamentMatch ? 'tournament' : initialMode);

  useEffect(() => {
    if (!initialTournamentMatch) {
      setMatchMode(initialMode);
    }
  }, [initialMode, initialTournamentMatch]);
  const [tournamentName, setTournamentName] = useState(
    initialTournamentMatch?.tournamentName || 'Gully Premier League'
  );
  const [numTeams, setNumTeams] = useState(initialTournamentMatch?.teams?.length || 4);
  const [matchesPerPair, setMatchesPerPair] = useState(1);
  const [tourneyTeams, setTourneyTeams] = useState(
    initialTournamentMatch?.teams || ['Team 1', 'Team 2', 'Team 3', 'Team 4']
  );
  const [scheduledMatches, setScheduledMatches] = useState(
    initialTournamentMatch?.schedule || []
  );
  const [tourneyStep, setTourneyStep] = useState(
    initialTournamentMatch?.schedule?.length > 0 ? 2 : 1
  );
  const [completedHistory, setCompletedHistory] = useState([]);
  const [format, setFormat] = useState('T20');
  const [overs, setOvers] = useState(20);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState(4);
  const [maxWickets, setMaxWickets] = useState(10);
  const [venue, setVenue] = useState('Local Cricket Ground');

  const [teamAName, setTeamAName] = useState(initialTournamentMatch?.match?.teamA || 'Team A');
  const [teamBName, setTeamBName] = useState(initialTournamentMatch?.match?.teamB || 'Team B');
  const [selectedMatchType, setSelectedMatchType] = useState(initialTournamentMatch?.match?.matchType || '');

  // Coin toss state
  const [callingTeam, setCallingTeam] = useState('A');
  const [tossCall, setTossCall] = useState('Heads');
  const [isFlipping, setIsFlipping] = useState(false);
  const [coinSide, setCoinSide] = useState('Heads');
  const [tossWinner, setTossWinner] = useState(initialTournamentMatch?.match?.teamA || 'Team A');
  const [tossDecision, setTossDecision] = useState('Bat');
  const [coinResult, setCoinResult] = useState('');

  const [opener1, setOpener1] = useState('Batsman 1');
  const [opener2, setOpener2] = useState('Batsman 2');
  const [openingBowler, setOpeningBowler] = useState('Bowler 1');

  useEffect(() => {
    const loaded = getTeams();
    setTeams(loaded);
    setCompletedHistory(getMatchHistory());
    if (!forceNew && !initialTournamentMatch && initialMode === 'tournament') {
      const savedTournaments = getTournaments();
      if (savedTournaments.length > 0) {
        const latest = savedTournaments[0];
        setTournamentName(latest.name);
        if (latest.teams?.length >= 2) {
          setNumTeams(latest.teams.length);
          setTourneyTeams(latest.teams);
        }
        if (latest.schedule?.length > 0) {
          setScheduledMatches(latest.schedule);
          setTourneyStep(2);
          const hist = getMatchHistory();
          const firstPending =
            latest.schedule.find(
              (m) =>
                !hist.some(
                  (h) =>
                    (h.teamA?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase() &&
                      h.teamB?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
                    (h.teamA?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase() &&
                      h.teamB?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase())
                )
            ) || latest.schedule[0];
          if (playoffTeamA && playoffTeamB) {
            setTeamAName(playoffTeamA);
            setTeamBName(playoffTeamB);
            setTossWinner(playoffTeamA);
          } else if (firstPending) {
            setTeamAName(firstPending.teamA);
            setTeamBName(firstPending.teamB);
            setTossWinner(firstPending.teamA);
            setSelectedMatchType(firstPending.matchType || '');
          }
        }
      }
    }
  }, [initialMode, initialTournamentMatch]);

  const matchedTeamA = teams.find((t) => t.name.toLowerCase() === teamAName.trim().toLowerCase());
  const matchedTeamB = teams.find((t) => t.name.toLowerCase() === teamBName.trim().toLowerCase());

  const teamAObj = matchedTeamA || {
    id: `custom-a-${Date.now()}`,
    name: teamAName.trim() || 'Team A',
    shortName: (teamAName.trim() || 'TMA').slice(0, 3).toUpperCase(),
    color: '#16a34a',
    players: [],
  };
  const teamBObj = matchedTeamB || {
    id: `custom-b-${Date.now()}`,
    name: teamBName.trim() || 'Team B',
    shortName: (teamBName.trim() || 'TMB').slice(0, 3).toUpperCase(),
    color: '#2563eb',
    players: [],
  };

  const handleFormatChange = (fmt) => {
    setFormat(fmt);
    setOvers(FORMAT_PRESETS[fmt].overs);
    setMaxOversPerBowler(FORMAT_PRESETS[fmt].maxBowler);
  };

  const handleNumTeamsChange = (val) => {
    setNumTeams(val);
    if (val === '') return;
    const count = Math.max(2, Math.min(16, Number(val)));
    if (!Number.isNaN(count)) {
      setTourneyTeams((prev) => {
        const next = [...prev];
        while (next.length < count) next.push(`Team ${next.length + 1}`);
        return next.slice(0, count);
      });
    }
  };

  const handleScheduleMatches = () => {
    const cleanTeams = tourneyTeams.map((t, i) => t.trim() || `Team ${i + 1}`);
    const repeats = Math.max(1, Math.min(10, Number(matchesPerPair) || 1));
    const allPairs = [];
    for (let r = 0; r < repeats; r++) {
      for (let i = 0; i < cleanTeams.length; i++) {
        for (let j = i + 1; j < cleanTeams.length; j++) {
          allPairs.push({ teamA: cleanTeams[i], teamB: cleanTeams[j] });
        }
      }
    }
    for (let i = allPairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allPairs[i], allPairs[j]] = [allPairs[j], allPairs[i]];
    }
    const ordered = [];
    const remaining = [...allPairs];
    let lastTeams = new Set();
    while (remaining.length > 0) {
      const idx = remaining.findIndex((m) => !lastTeams.has(m.teamA) && !lastTeams.has(m.teamB));
      const chosen = remaining.splice(idx !== -1 ? idx : 0, 1)[0];
      ordered.push({ ...chosen, matchNo: ordered.length + 1 });
      lastTeams = new Set([chosen.teamA, chosen.teamB]);
    }
    setScheduledMatches(ordered);
    saveTournament(tournamentName || 'Default Tournament', cleanTeams, ordered);
    setTourneyStep(2);
    if (ordered.length > 0) {
      setTeamAName(ordered[0].teamA);
      setTeamBName(ordered[0].teamB);
      setTossWinner(ordered[0].teamA);
    }
  };

  const handleFlipCoin = () => {
    if (isFlipping) return;
    setIsFlipping(true);
    setCoinResult('');

    const outcome = Math.random() < 0.5 ? 'Heads' : 'Tails';
    const callerName = callingTeam === 'A' ? teamAObj.name : teamBObj.name;
    const otherName = callingTeam === 'A' ? teamBObj.name : teamAObj.name;
    const winner = outcome === tossCall ? callerName : otherName;

    setTimeout(() => {
      setCoinSide(outcome);
      setTossWinner(winner);
      setIsFlipping(false);
      setCoinResult(`${outcome}! ${callerName} called ${tossCall} — ${winner} won the toss!`);
    }, 1200);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!teamAName.trim() || !teamBName.trim()) return;
    if (teamAName.trim().toLowerCase() === teamBName.trim().toLowerCase()) return;

    if (matchMode === 'tournament') {
      const cleanTeams = tourneyTeams.map((t, i) => t.trim() || `Team ${i + 1}`);
      saveTournament(tournamentName || 'Default Tournament', cleanTeams);
    }

    onStartMatch({
      matchMode,
      tournamentName,
      playoffStage: playoffStage || (selectedMatchType && selectedMatchType !== 'League Match' ? selectedMatchType : ''),
      format,
      overs: Number(overs) || 20,
      maxOversPerBowler: Number(maxOversPerBowler) || 4,
      maxWickets: Number(maxWickets) || 10,
      venue: venue.trim() || 'Local Ground',
      teamA: teamAObj,
      teamB: teamBObj,
      tossWinner: tossWinner || teamAObj.name,
      tossDecision,
      opener1: opener1.trim() || 'Batsman 1',
      opener2: opener2.trim() || 'Batsman 2',
      openingBowler: openingBowler.trim() || 'Bowler 1',
    });
  };

  const isSameTeam =
    teamAName.trim() &&
    teamBName.trim() &&
    teamAName.trim().toLowerCase() === teamBName.trim().toLowerCase();

  const hasDuplicatePlayers =
    opener1 === opener2 || opener1 === openingBowler || opener2 === openingBowler;

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 sm:p-6 space-y-5 max-w-2xl mx-auto">
      <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            {matchMode === 'tournament'
              ? tourneyStep === 1
                ? 'Tournament Setup'
                : 'Match Setup'
              : 'Normal Match Setup'}
          </h2>
          <p className="text-xs text-slate-500">
            {matchMode === 'tournament' && tourneyStep === 1
              ? 'Enter tournament name, number of teams, team names, and schedule matches'
              : 'Enter your team names, player names, and flip the coin for the toss'}
          </p>
        </div>
        {matchMode === 'tournament' && tourneyStep === 2 && (
          <button
            type="button"
            onClick={() => setTourneyStep(1)}
            className="text-xs font-semibold text-amber-700 hover:underline"
          >
            ← Edit Tournament
          </button>
        )}
      </div>

      {matchMode === 'tournament' && tourneyStep === 1 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center space-y-3">
          <div className="text-2xl">🏆</div>
          <h3 className="text-base font-bold text-amber-900">Complete Tournament Setup First</h3>
          <p className="text-xs text-amber-800">
            Please go to <strong>Tournament Setup</strong> to enter teams and schedule matches before setting up a match.
          </p>
          <a
            href="/tournament-setup"
            className="inline-block bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition"
          >
            Go to Tournament Setup
          </a>
        </div>
      )}

      {/* Format & Overs (shown in Normal mode or Tournament Step 2) */}
      {(matchMode !== 'tournament' || tourneyStep === 2) && (
      <>
      {matchMode === 'tournament' && playoffStage ? (
        <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-xl p-5 text-center shadow-md space-y-1">
          <div className="text-xs font-bold uppercase tracking-widest text-amber-100">🏆 Tournament Playoff</div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-wide">{playoffStage}</div>
          <div className="text-base sm:text-lg font-bold pt-1">
            {teamAName} <span className="text-amber-200 font-normal">vs</span> {teamBName}
          </div>
        </div>
      ) : matchMode === 'tournament' && scheduledMatches.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 space-y-1.5">
          <div className="text-[11px] font-bold uppercase text-amber-800">
            Scheduled Matches (Click a match to load teams)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
            {scheduledMatches.map((m, idx) => {
              const pairKey = [m.teamA.trim().toLowerCase(), m.teamB.trim().toLowerCase()].sort().join('|');
              const occurrenceInSchedule = scheduledMatches
                .slice(0, idx + 1)
                .filter((x) => [x.teamA.trim().toLowerCase(), x.teamB.trim().toLowerCase()].sort().join('|') === pairKey)
                .length;
              const completedCountForPair = completedHistory.filter(
                (h) =>
                  !h.rematched &&
                  h.matchMode === 'tournament' &&
                  (h.tournamentName || '') === tournamentName.trim() &&
                  [h.teamA?.name?.trim().toLowerCase(), h.teamB?.name?.trim().toLowerCase()].sort().join('|') === pairKey
              ).length;
              const isDone = completedCountForPair >= occurrenceInSchedule;
              return (
                <button
                  key={m.matchNo}
                  type="button"
                  onClick={() => {
                    setTeamAName(m.teamA);
                    setTeamBName(m.teamB);
                    setTossWinner(m.teamA);
                    setSelectedMatchType(m.matchType || '');
                  }}
                  className={`text-left border rounded-md px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 ${
                    isDone ? 'bg-green-50 border-green-300' : 'bg-white hover:bg-amber-100 border-amber-200'
                  }`}
                >
                  <span className="font-bold text-amber-700 flex items-center gap-1">
                    <span>M{m.matchNo}</span>
                    {m.matchType === 'Qualifier' && <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded">Q</span>}
                    {m.matchType === 'Eliminator' && <span className="bg-purple-600 text-white text-[10px] px-1.5 py-0.5 rounded">E</span>}
                    {m.matchType === 'Semi Final' && <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded">SF</span>}
                    {m.matchType === 'Final' && <span className="bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded">F</span>}
                  </span>
                  <span className="font-medium flex-1 truncate">{m.teamA} vs {m.teamB}</span>
                  {isDone && (
                    <span className="bg-green-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                      Completed
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase text-slate-500">Match Format</label>
        <div className="grid grid-cols-4 gap-2">
          {Object.keys(FORMAT_PRESETS).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => handleFormatChange(fmt)}
              className={`py-2 rounded-lg text-xs font-bold border transition ${
                format === fmt
                  ? 'bg-green-600 text-white border-green-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div>
            <label className="text-[11px] text-slate-500">Overs</label>
            <input
              type="number"
              min={1}
              max={90}
              value={overs}
              onChange={(e) => setOvers(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-500">Max Ov / Bowler</label>
            <input
              type="number"
              min={1}
              max={50}
              value={maxOversPerBowler}
              onChange={(e) => setMaxOversPerBowler(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-500">Wickets</label>
            <input
              type="number"
              min={1}
              max={10}
              value={maxWickets}
              onChange={(e) => setMaxWickets(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Venue */}
      <div>
        <label className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1 mb-1">
          <MapPin className="w-3.5 h-3.5" /> Venue
        </label>
        <input
          type="text"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          className="w-full border border-slate-300 rounded-md px-3 py-1.5 text-sm"
          placeholder="Stadium / Ground name"
        />
      </div>

      {/* Custom or Saved Team Names */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-bold uppercase text-slate-500 mb-1 block">Team A Name</label>
          {matchMode === 'tournament' && tourneyTeams.length > 0 ? (
            <select
              value={teamAName}
              onChange={(e) => {
                setTeamAName(e.target.value);
                setTossWinner(e.target.value);
              }}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-medium bg-white"
            >
              {tourneyTeams.map((t, i) => (
                <option key={i} value={t}>
                  {t}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              list="saved-teams-list"
              value={teamAName}
              onChange={(e) => {
                setTeamAName(e.target.value);
                setTossWinner(e.target.value);
              }}
              placeholder="Enter Team A name"
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-medium"
              required
            />
          )}
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-slate-500 mb-1 block">Team B Name</label>
          {matchMode === 'tournament' && tourneyTeams.length > 0 ? (
            <select
              value={teamBName}
              onChange={(e) => setTeamBName(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-medium bg-white"
            >
              {tourneyTeams.map((t, i) => (
                <option key={i} value={t}>
                  {t}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              list="saved-teams-list"
              value={teamBName}
              onChange={(e) => setTeamBName(e.target.value)}
              placeholder="Enter Team B name"
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-medium"
              required
            />
          )}
        </div>
        <datalist id="saved-teams-list">
          {teams.map((t) => (
            <option key={t.id} value={t.name} />
          ))}
        </datalist>
      </div>

      {isSameTeam && (
        <p className="text-xs text-red-600 font-medium">Team A and Team B must have different names.</p>
      )}

      {/* Animated Coin Toss */}
      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-slate-600 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-500" />
            Live Coin Toss
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] text-slate-500 block mb-1">Who Calls?</label>
            <select
              value={callingTeam}
              onChange={(e) => setCallingTeam(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm bg-white"
            >
              <option value="A">{teamAObj.name}</option>
              <option value="B">{teamBObj.name}</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] text-slate-500 block mb-1">Call</label>
            <div className="grid grid-cols-2 gap-1.5">
              {['Heads', 'Tails'].map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setTossCall(side)}
                  className={`py-1.5 rounded-md text-xs font-bold border transition ${
                    tossCall === side
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {side}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Coin Animation Area */}
        <style>{`
          @keyframes coinTossUpDown {
            0%   { transform: translateY(0) scale(1) rotateX(0deg); }
            50%  { transform: translateY(-90px) scale(2.4) rotateX(540deg); }
            100% { transform: translateY(0) scale(1) rotateX(1080deg); }
          }
          .coin-flip-anim {
            animation: coinTossUpDown 1.2s cubic-bezier(0.3, 0.8, 0.4, 1) forwards;
          }
        `}</style>
        <div className="flex flex-col items-center py-3 space-y-2">
          <div
            className={`w-16 h-16 rounded-full border-4 border-amber-600 bg-gradient-to-br from-amber-300 to-amber-500 shadow-md flex items-center justify-center font-extrabold text-amber-950 text-xs select-none ${
              isFlipping ? 'coin-flip-anim' : ''
            }`}
          >
            {isFlipping ? '...' : coinSide.toUpperCase()}
          </div>
          <button
            type="button"
            onClick={handleFlipCoin}
            disabled={isFlipping}
            className="bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white font-bold text-xs px-4 py-1.5 rounded-full shadow-sm transition"
          >
            {isFlipping ? 'Flipping...' : 'Flip Coin'}
          </button>
          {coinResult && <div className="text-xs font-semibold text-amber-800 text-center">{coinResult}</div>}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
          <div>
            <label className="text-[11px] text-slate-500">Toss Winner</label>
            <select
              value={tossWinner}
              onChange={(e) => setTossWinner(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm bg-white"
            >
              <option value={teamAObj.name}>{teamAObj.name}</option>
              <option value={teamBObj.name}>{teamBObj.name}</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] text-slate-500">Decision</label>
            <select
              value={tossDecision}
              onChange={(e) => setTossDecision(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm bg-white"
            >
              <option value="Bat">Elected to Bat</option>
              <option value="Bowl">Elected to Bowl</option>
            </select>
          </div>
        </div>
      </div>

      {/* Opening Players */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="text-[11px] font-bold uppercase text-slate-500">Striker Name</label>
          <input
            type="text"
            value={opener1}
            onChange={(e) => setOpener1(e.target.value)}
            placeholder="Striker"
            className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
            required
          />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-slate-500">Non-Striker Name</label>
          <input
            type="text"
            value={opener2}
            onChange={(e) => setOpener2(e.target.value)}
            placeholder="Non-Striker"
            className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
            required
          />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-slate-500">Opening Bowler</label>
          <input
            type="text"
            value={openingBowler}
            onChange={(e) => setOpeningBowler(e.target.value)}
            placeholder="Bowler"
            className="w-full border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
            required
          />
        </div>
      </div>

      {hasDuplicatePlayers && (
        <p className="text-xs text-red-600 font-medium">
          Striker, Non-Striker, and Opening Bowler must have unique names.
        </p>
      )}
      <button
        type="submit"
        disabled={Boolean(isSameTeam) || hasDuplicatePlayers}
        className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2"
      >
        <Play className="w-4 h-4" />
        Start Match
      </button>
      </>
      )}
    </form>
  );
}
