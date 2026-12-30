'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { getMatchHistory, clearMatchHistory, getTournaments, saveActiveMatch } from '@/lib/cricketStore';
import { formatOvers } from '@/lib/cricketEngine';
import { Trophy, Calendar, Award, Trash2 } from 'lucide-react';

export default function MatchesPage() {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [matches, setMatches] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [activeTab, setActiveTab] = useState('tournament'); // 'tournament' | 'normal'
  const [selectedTournament, setSelectedTournament] = useState('ALL');
  const [showPlayoffPrompt, setShowPlayoffPrompt] = useState(false);
  const [playoffInput, setPlayoffInput] = useState(4);
  const [playoffCount, setPlayoffCount] = useState(0);

  // Tournament Scheduler State
  const [numTeams, setNumTeams] = useState(4);
  const [teamInputs, setTeamInputs] = useState(['Team 1', 'Team 2', 'Team 3', 'Team 4']);
  const [scheduledMatches, setScheduledMatches] = useState([]);

  useEffect(() => {
    setMatches(getMatchHistory());
    setTournaments(getTournaments());
    setHydrated(true);
  }, []);

  const tournamentMatches = useMemo(() => {
    const tMatches = matches.filter((m) => m.matchMode === 'tournament');
    if (selectedTournament === 'ALL') return tMatches;
    return tMatches.filter((m) => (m.tournamentName || 'Default Tournament') === selectedTournament);
  }, [matches, selectedTournament]);

  const normalMatches = useMemo(
    () => matches.filter((m) => m.matchMode !== 'tournament'),
    [matches]
  );

  const tournamentNames = useMemo(() => {
    const names = new Set([
      ...tournaments.map((t) => t.name),
      ...matches
        .filter((m) => m.matchMode === 'tournament')
        .map((m) => m.tournamentName || 'Default Tournament'),
    ]);
    return Array.from(names);
  }, [matches, tournaments]);

  const pointsTable = useMemo(() => {
    const map = {};
    const ensure = (name) => {
      if (!map[name]) {
        map[name] = {
          name,
          played: 0,
          won: 0,
          lost: 0,
          tied: 0,
          points: 0,
          runsFor: 0,
          ballsFor: 0,
          runsAgainst: 0,
          ballsAgainst: 0,
          nrr: 0,
        };
      }
      return map[name];
    };

    // Pre-populate all participating teams as soon as tournament starts
    tournaments
      .filter((t) => selectedTournament === 'ALL' || t.name === selectedTournament)
      .forEach((t) => {
        t.teams?.forEach((teamName) => ensure(teamName));
      });

    tournamentMatches.forEach((m) => {
      if (m.playoffStage) return;
      const tA = ensure(m.teamA?.name || m.innings?.[0]?.battingTeam || 'Team A');
      const tB = ensure(m.teamB?.name || m.innings?.[0]?.bowlingTeam || 'Team B');
      tA.played += 1;
      tB.played += 1;

      if (m.result?.includes('Tied') || m.result?.includes('No Result')) {
        tA.tied += 1;
        tB.tied += 1;
        tA.points += 1;
        tB.points += 1;
      } else if (m.result?.startsWith(tA.name)) {
        tA.won += 1;
        tA.points += 2;
        tB.lost += 1;
      } else if (m.result?.startsWith(tB.name)) {
        tB.won += 1;
        tB.points += 2;
        tA.lost += 1;
      }

      // Accumulate runs & overs for IPL-style NRR
      m.innings?.forEach((inn) => {
        const bat = ensure(inn.battingTeam);
        const bowl = ensure(inn.bowlingTeam);
        const isAllOut = inn.wickets >= (m.maxWickets || 10);
        const ballsFaced = isAllOut ? (m.overs || 20) * 6 : inn.balls || 0;
        bat.runsFor += inn.runs || 0;
        bat.ballsFor += ballsFaced;
        bowl.runsAgainst += inn.runs || 0;
        bowl.ballsAgainst += ballsFaced;
      });
    });

    return Object.values(map)
      .map((row) => {
        const forRate = row.ballsFor > 0 ? (row.runsFor / row.ballsFor) * 6 : 0;
        const againstRate = row.ballsAgainst > 0 ? (row.runsAgainst / row.ballsAgainst) * 6 : 0;
        return { ...row, nrr: forRate - againstRate };
      })
      .sort((a, b) => b.points - a.points || b.nrr - a.nrr || b.won - a.won);
  }, [tournamentMatches, tournaments, selectedTournament]);

  const { topBatsmen, topBowlers } = useMemo(() => {
    const batMap = {};
    const bowlMap = {};

    tournamentMatches.forEach((m) => {
      if (m.playoffStage) return;
      m.innings?.forEach((inn) => {
        inn.battingCard?.forEach((b) => {
          if (!batMap[b.name]) {
            batMap[b.name] = { id: b.name, name: b.name, teamShort: inn.battingTeam, stats: { runs: 0 } };
          }
          batMap[b.name].stats.runs += b.runs || 0;
        });
        inn.bowlingCard?.forEach((bw) => {
          if (!bowlMap[bw.name]) {
            bowlMap[bw.name] = { id: bw.name, name: bw.name, teamShort: inn.bowlingTeam, stats: { wickets: 0 } };
          }
          bowlMap[bw.name].stats.wickets += bw.wickets || 0;
        });
      });
    });

    const batsmen = Object.values(batMap)
      .filter((p) => p.stats.runs > 0)
      .sort((a, b) => b.stats.runs - a.stats.runs)
      .slice(0, 5);
    const bowlers = Object.values(bowlMap)
      .filter((p) => p.stats.wickets > 0)
      .sort((a, b) => b.stats.wickets - a.stats.wickets)
      .slice(0, 5);
    return { topBatsmen: batsmen, topBowlers: bowlers };
  }, [tournamentMatches]);

  const handleClear = () => {
    clearMatchHistory();
    setMatches([]);
  };

  const handleNumTeamsChange = (val) => {
    const count = Math.max(2, Math.min(16, Number(val) || 2));
    setNumTeams(count);
    setTeamInputs((prev) => {
      const next = [...prev];
      while (next.length < count) next.push(`Team ${next.length + 1}`);
      return next.slice(0, count);
    });
  };

  const handleTeamInputChange = (idx, value) => {
    setTeamInputs((prev) => prev.map((t, i) => (i === idx ? value : t)));
  };

  const handleScheduleMatches = (e) => {
    e.preventDefault();
    const cleanTeams = teamInputs.map((t, i) => t.trim() || `Team ${i + 1}`);
    const allPairs = [];
    for (let i = 0; i < cleanTeams.length; i++) {
      for (let j = i + 1; j < cleanTeams.length; j++) {
        allPairs.push({ teamA: cleanTeams[i], teamB: cleanTeams[j] });
      }
    }

    // Shuffle pairs randomly
    for (let i = allPairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allPairs[i], allPairs[j]] = [allPairs[j], allPairs[i]];
    }

    // Order matches so no team plays continuously (back-to-back)
    const ordered = [];
    const remaining = [...allPairs];
    let lastTeams = new Set();

    while (remaining.length > 0) {
      const idx = remaining.findIndex(
        (m) => !lastTeams.has(m.teamA) && !lastTeams.has(m.teamB)
      );
      const chosenIdx = idx !== -1 ? idx : 0;
      const chosen = remaining.splice(chosenIdx, 1)[0];
      ordered.push({ ...chosen, matchNo: ordered.length + 1 });
      lastTeams = new Set([chosen.teamA, chosen.teamB]);
    }

    setScheduledMatches(ordered);
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <Navbar />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Navbar />
      <main className="w-full px-4 sm:px-8 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Trophy className="w-6 h-6 text-amber-500" />
              Matches, Points Table &amp; Leaders
            </h1>
            <p className="text-sm text-slate-500">Tournament standings, completed match results, and career leaders.</p>
          </div>
        </div>

        {/* Tournament Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="px-4 py-2 rounded-lg text-sm font-bold bg-amber-500 text-white">
            Tournaments ({matches.filter((m) => m.matchMode === 'tournament').length})
          </div>
        </div>

        {activeTab === 'tournament' ? (
          <>
            {/* Points Table */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 mb-3">Tournament Points Table</h2>
          {pointsTable.length === 0 ? (
            <p className="text-sm text-slate-400 py-4 text-center">Complete a match to populate the points table.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="py-2 px-3">Team</th>
                    <th className="py-2 px-3 text-center">P</th>
                    <th className="py-2 px-3 text-center">W</th>
                    <th className="py-2 px-3 text-center">L</th>
                    <th className="py-2 px-3 text-center">T</th>
                    <th className="py-2 px-3 text-center">PTS</th>
                    <th className="py-2 px-3 text-center">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pointsTable.map((row, idx) => {
                    const isQualified = playoffCount > 0 && idx < playoffCount;
                    return (
                      <tr
                        key={row.name}
                        className={`transition-all duration-500 ${
                          isQualified
                            ? 'bg-emerald-50/90 border-l-4 border-l-emerald-500 animate-pulse'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-semibold flex items-center gap-2">
                          <span>{row.name}</span>
                          {isQualified && (
                            <span className="bg-emerald-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded">
                              Q
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">{row.played}</td>
                        <td className="py-2.5 px-3 text-center text-green-600 font-medium">{row.won}</td>
                        <td className="py-2.5 px-3 text-center text-red-500">{row.lost}</td>
                        <td className="py-2.5 px-3 text-center">{row.tied}</td>
                        <td className="py-2.5 px-3 text-center font-bold">{row.points}</td>
                        <td className={`py-2.5 px-3 text-center font-mono text-xs font-semibold ${row.nrr >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                          {row.nrr >= 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Leaders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <h2 className="font-bold text-sm uppercase tracking-wider text-orange-600 mb-3 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              Orange Cap (Most Runs)
            </h2>
            {topBatsmen.length === 0 ? (
              <p className="text-sm text-slate-400">No batting stats recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {topBatsmen.map((p, idx) => (
                  <div key={p.id} className="flex items-center justify-between text-sm py-1 border-b border-slate-100 last:border-0">
                    <div>
                      <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                      <Link href={`/player/${encodeURIComponent(p.name)}`} className="font-semibold hover:underline text-slate-900">
                        {p.name}
                      </Link>
                      <span className="text-xs text-slate-400 ml-1.5">({p.teamShort})</span>
                    </div>
                    <span className="font-bold text-orange-600">{p.stats.runs} runs</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <h2 className="font-bold text-sm uppercase tracking-wider text-purple-600 mb-3 flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              Purple Cap (Most Wickets)
            </h2>
            {topBowlers.length === 0 ? (
              <p className="text-sm text-slate-400">No bowling stats recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {topBowlers.map((p, idx) => (
                  <div key={p.id} className="flex items-center justify-between text-sm py-1 border-b border-slate-100 last:border-0">
                    <div>
                      <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                      <Link href={`/player/${encodeURIComponent(p.name)}`} className="font-semibold hover:underline text-slate-900">
                        {p.name}
                      </Link>
                      <span className="text-xs text-slate-400 ml-1.5">({p.teamShort})</span>
                    </div>
                    <span className="font-bold text-purple-600">{p.stats.wickets} wkts</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Match History */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
          <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            Tournament Matches ({tournamentMatches.length})
          </h2>
          {tournamentMatches.length === 0 ? (
            <p className="text-sm text-slate-400 py-4 text-center">No completed tournament matches yet.</p>
          ) : (
            <div className="space-y-3">
              {tournamentMatches.map((m) => (
                <div key={m.id} className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span>
                      <strong className="text-amber-700">{m.tournamentName || 'Tournament'}</strong> • {m.format} • {m.venue}
                    </span>
                    <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                    {m.innings?.map((inn, i) => (
                      <div key={i} className="bg-white rounded-md px-3 py-2 border border-slate-200 flex items-center justify-between">
                        <span className="font-semibold text-sm">{inn.battingTeam}</span>
                        <span className="font-bold text-sm">
                          {inn.runs}/{inn.wickets} <span className="text-xs text-slate-500 font-normal">({formatOvers(inn.balls)} ov)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-green-700">{m.result}</span>
                    <div className="flex items-center gap-2">
                      {m.manOfTheMatch && (
                        <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
                          MoM: {m.manOfTheMatch}
                        </span>
                      )}
                      <Link
                        href={`/scorecard?matchId=${m.id}`}
                        className="bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1 rounded-md font-semibold transition"
                      >
                        Scoreboard
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
          </>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
            <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              Normal Matches ({normalMatches.length})
            </h2>
            {normalMatches.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No completed normal matches yet.</p>
            ) : (
              <div className="space-y-3">
                {normalMatches.map((m) => (
                  <div key={m.id} className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                      <span>{m.format} • {m.venue}</span>
                      <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                      {m.innings?.map((inn, i) => (
                        <div key={i} className="bg-white rounded-md px-3 py-2 border border-slate-200 flex items-center justify-between">
                          <span className="font-semibold text-sm">{inn.battingTeam}</span>
                          <span className="font-bold text-sm">
                            {inn.runs}/{inn.wickets} <span className="text-xs text-slate-500 font-normal">({formatOvers(inn.balls)} ov)</span>
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-green-700">{m.result}</span>
                      {m.manOfTheMatch && (
                        <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
                          MoM: {m.manOfTheMatch}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
