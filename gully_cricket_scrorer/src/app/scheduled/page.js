'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { io } from 'socket.io-client';
import { getTournaments, getMatchHistory, getActiveMatch, saveTournament } from '@/lib/cricketStore';
import { Calendar, CheckCircle2, Plus, Pencil, Trash2 } from 'lucide-react';

export default function ScheduledPage() {
  const [tournaments, setTournaments] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);
  const [addingFor, setAddingFor] = useState(null);
  const [customTeamA, setCustomTeamA] = useState('');
  const [customTeamB, setCustomTeamB] = useState('');
  const [customMatchType, setCustomMatchType] = useState('League Match');
  const [editingMatches, setEditingMatches] = useState(false);

  useEffect(() => {
    setTournaments(getTournaments());
    setHistory(getMatchHistory());
    setActiveMatch(getActiveMatch());
  }, []);

  const handleAddCustomMatch = (e) => {
    e.preventDefault();
    if (!addingFor || !customTeamA.trim() || !customTeamB.trim()) return;
    if (customTeamA.trim().toLowerCase() === customTeamB.trim().toLowerCase()) return;
    const t = tournaments.find((x) => x.name === addingFor);
    if (!t) return;
    const nextSchedule = [
      ...(t.schedule || []),
      {
        matchNo: (t.schedule?.length || 0) + 1,
        matchType: customMatchType,
        teamA: customTeamA.trim(),
        teamB: customTeamB.trim(),
      },
    ];
    const nextTeams = Array.from(new Set([...(t.teams || []), customTeamA.trim(), customTeamB.trim()]));
    saveTournament(t.name, nextTeams, nextSchedule);
    setTournaments(getTournaments());
    syncScheduleToRoom(nextSchedule);
    setAddingFor(null);
    setCustomTeamA('');
    setCustomTeamB('');
  };

  const syncScheduleToRoom = (nextSchedule) => {
    try {
      const roomCode =
        localStorage.getItem('cric_mgmt_room_v1') ||
        localStorage.getItem('cric_mgmt_tourney_room_v1');
      if (!roomCode) return;
      const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, { path: '/api/socket', transports: ['websocket', 'polling'] });
      socket.on('connect', () => {
        socket.emit('schedule-update', {
          roomCode,
          tournamentSchedule: nextSchedule,
        });
        setTimeout(() => socket.disconnect(), 400);
      });
    } catch {}
  };

  const handleRemoveMatch = (tourneyName, matchNo) => {
    const t = tournaments.find((x) => x.name === tourneyName);
    if (!t) return;
    const nextSchedule = (t.schedule || [])
      .filter((m) => m.matchNo !== matchNo)
      .map((m, idx) => ({ ...m, matchNo: idx + 1 }));
    const nextTeams = Array.from(
      new Set(nextSchedule.flatMap((m) => [m.teamA, m.teamB]).filter(Boolean))
    );
    saveTournament(t.name, nextTeams, nextSchedule);
    setTournaments(getTournaments());
    syncScheduleToRoom(nextSchedule);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Navbar />
      <main className="w-full px-4 sm:px-8 py-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Calendar className="w-6 h-6 text-amber-500" />
              Scheduled Matches
            </h1>
            <p className="text-sm text-slate-500">All tournament fixtures and their completion status.</p>
          </div>
          <Link href="/" className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-2 rounded-lg">
            Go to Score
          </Link>
        </div>
        <p className="text-xs sm:text-sm font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg text-center">
          You can add playoff matches to play playoffs
        </p>

        {tournaments.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-slate-500 border border-slate-200">
            No tournament scheduled yet. Go to <strong>Scorer → Tournament</strong> to schedule matches.
          </div>
        ) : (
          tournaments.map((t) => (
            <div key={t.name} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-base text-amber-700">{t.name}</h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMatches((v) => !v)}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 border transition ${
                      editingMatches
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {editingMatches ? 'Done' : 'Edit Matches'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingFor(t.name);
                      setCustomTeamA(t.teams?.[0] || '');
                      setCustomTeamB(t.teams?.[1] || '');
                    }}
                    className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Custom Match
                  </button>
                </div>
              </div>
              {!t.schedule || t.schedule.length === 0 ? (
                <p className="text-xs text-slate-400">No matches scheduled for this tournament.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {t.schedule.map((m, idx) => {
                    const pairKey = [m.teamA.trim().toLowerCase(), m.teamB.trim().toLowerCase()].sort().join('|');
                    const occurrenceInSchedule = t.schedule
                      .slice(0, idx + 1)
                      .filter((x) => [x.teamA.trim().toLowerCase(), x.teamB.trim().toLowerCase()].sort().join('|') === pairKey)
                      .length;
                    const completedCountForPair = history.filter(
                      (h) =>
                        !h.rematched &&
                        [h.teamA?.name?.trim().toLowerCase(), h.teamB?.name?.trim().toLowerCase()].sort().join('|') === pairKey
                    ).length;
                    const isDone = completedCountForPair >= occurrenceInSchedule;
                    const isLive =
                      !isDone &&
                      activeMatch &&
                      activeMatch.status !== 'completed' &&
                      (activeMatch.scheduleMatchNo != null
                        ? Number(activeMatch.scheduleMatchNo) === Number(m.matchNo)
                        : occurrenceInSchedule === completedCountForPair + 1 &&
                          ((activeMatch.teamA?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase() &&
                            activeMatch.teamB?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
                            (activeMatch.teamA?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase() &&
                              activeMatch.teamB?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase())));
                    const handleAddCustomMatch = (e) => {
    e.preventDefault();
    if (!addingFor || !customTeamA.trim() || !customTeamB.trim()) return;
    if (customTeamA.trim().toLowerCase() === customTeamB.trim().toLowerCase()) return;
    const t = tournaments.find((x) => x.name === addingFor);
    if (!t) return;
    const nextSchedule = [
      ...(t.schedule || []),
      {
        matchNo: (t.schedule?.length || 0) + 1,
        matchType: customMatchType,
        teamA: customTeamA.trim(),
        teamB: customTeamB.trim(),
      },
    ];
    const nextTeams = Array.from(new Set([...(t.teams || []), customTeamA.trim(), customTeamB.trim()]));
    saveTournament(t.name, nextTeams, nextSchedule);
    setTournaments(getTournaments());
    syncScheduleToRoom(nextSchedule);
    setAddingFor(null);
    setCustomTeamA('');
    setCustomTeamB('');
  };

  const syncScheduleToRoom = (nextSchedule) => {
    try {
      const roomCode =
        localStorage.getItem('cric_mgmt_room_v1') ||
        localStorage.getItem('cric_mgmt_tourney_room_v1');
      if (!roomCode) return;
      const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, { path: '/api/socket', transports: ['websocket', 'polling'] });
      socket.on('connect', () => {
        socket.emit('schedule-update', {
          roomCode,
          tournamentSchedule: nextSchedule,
        });
        setTimeout(() => socket.disconnect(), 400);
      });
    } catch {}
  };

  const handleRemoveMatch = (tourneyName, matchNo) => {
    const t = tournaments.find((x) => x.name === tourneyName);
    if (!t) return;
    const nextSchedule = (t.schedule || [])
      .filter((m) => m.matchNo !== matchNo)
      .map((m, idx) => ({ ...m, matchNo: idx + 1 }));
    const nextTeams = Array.from(
      new Set(nextSchedule.flatMap((m) => [m.teamA, m.teamB]).filter(Boolean))
    );
    saveTournament(t.name, nextTeams, nextSchedule);
    setTournaments(getTournaments());
    syncScheduleToRoom(nextSchedule);
  };

  return (
                      <div
                        key={m.matchNo}
                        className={`border rounded-lg px-3 py-2.5 text-sm flex items-center justify-between gap-2 ${
                          isDone ? 'bg-green-50 border-green-300' : isLive ? 'bg-amber-50 border-amber-400' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <span className="text-xs font-bold text-amber-600 flex items-center gap-1.5 w-24 shrink-0">
                          <span>Match {m.matchNo}</span>
                          {m.matchType === 'Qualifier' && <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded">Q</span>}
                          {m.matchType === 'Eliminator' && <span className="bg-purple-600 text-white text-[10px] px-1.5 py-0.5 rounded">E</span>}
                          {m.matchType === 'Semi Final' && <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded">SF</span>}
                          {m.matchType === 'Final' && <span className="bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded">F</span>}
                        </span>
                        <span className="font-semibold flex-1 text-center">
                          {m.teamA} <span className="text-slate-400 font-normal">vs</span> {m.teamB}
                        </span>
                        <div className="w-24 flex items-center justify-end gap-1 shrink-0">
                          {isDone ? (
                            <span className="inline-flex items-center gap-1 bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                              <CheckCircle2 className="w-3 h-3" />
                              Completed
                            </span>
                          ) : isLive ? (
                            <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded animate-pulse">
                              LIVE
                            </span>
                          ) : null}
                          {editingMatches && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMatch(t.name, m.matchNo)}
                              className="text-red-500 hover:text-red-700 p-1"
                              title="Remove match"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </main>

      {addingFor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleAddCustomMatch} className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl space-y-3">
            <h3 className="font-bold text-base text-slate-900">Add Custom Match — {addingFor}</h3>
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Match Type</label>
              <select
                value={customMatchType}
                onChange={(e) => setCustomMatchType(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm mt-1 bg-white"
              >
                <option value="League Match">League Match</option>
                <option value="Qualifier">Qualifier</option>
                <option value="Eliminator">Eliminator</option>
                <option value="Semi Final">Semi Final</option>
                <option value="Final">Final</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Team A</label>
              <input
                type="text"
                value={customTeamA}
                onChange={(e) => setCustomTeamA(e.target.value)}
                placeholder="Team A"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm mt-1"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Team B</label>
              <input
                type="text"
                value={customTeamB}
                onChange={(e) => setCustomTeamB(e.target.value)}
                placeholder="Team B"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm mt-1"
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddingFor(null)} className="px-3 py-1.5 text-xs rounded-md border">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 text-xs rounded-md bg-amber-500 text-white font-bold">
                Add Match
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
