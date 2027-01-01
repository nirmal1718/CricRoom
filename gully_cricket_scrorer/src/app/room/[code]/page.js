'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { io } from 'socket.io-client';
import { Radio, Users, ArrowLeft, LogIn } from 'lucide-react';
import Navbar from '@/components/Navbar';
import MainScore from '@/components/MainScore';
import Score from '@/components/Score';
import ThisOver from '@/components/ThisOver';
import { speakCommentary } from '@/lib/tts';

export default function LiveRoomPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const roomCode = String(params?.code || '').toUpperCase();

  const [room, setRoom] = useState(null);
  const [matchState, setMatchState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewerCount, setViewerCount] = useState(1);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [manualAudioEnabled, setManualAudioEnabled] = useState(false);
  const manualAudioRef = useRef(false);
  const manualAudioElRef = useRef(null);
  useEffect(() => {
    manualAudioRef.current = manualAudioEnabled;
  }, [manualAudioEnabled]);
  const [viewerTab, setViewerTab] = useState('scorer'); // 'scorer' | 'scoreboard' | 'schedule' | 'table'
  const [scoreboardTab, setScoreboardTab] = useState(0);
  const lastSpokenIdRef = React.useRef('');

  useEffect(() => {
    if (matchState && typeof window !== 'undefined') {
      try {
        localStorage.setItem('cric_mgmt_viewer_match_v1', JSON.stringify(matchState));
      } catch {}
    }
  }, [matchState]);

  useEffect(() => {
    if (!audioEnabled) return;
    const latest = matchState?.commentary?.[0];
    if (latest && latest.id !== lastSpokenIdRef.current) {
      lastSpokenIdRef.current = latest.id;
      speakCommentary(latest.text);
    }
  }, [matchState, audioEnabled]);

  useEffect(() => {
    if (!roomCode || status !== 'authenticated') return;

    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('cric_mgmt_viewer_match_v1');
        if (cached) {
          setMatchState(JSON.parse(cached));
          setLoading(false);
        }
      } catch {}
    }

    let cancelled = false;
    let socket;
    const loadRoom = async () => {
      try {
        const res = await fetch(`/api/rooms/${roomCode}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || 'Room not found');
          setLoading(false);
          return;
        }
        setRoom(data.room);
        setMatchState(data.room.matchState || {});
        setLoading(false);

        socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, { path: '/api/socket' });
        socket.on('connect', () => {
          socket.emit('join-room', roomCode);
        });
        socket.on('score-update', (updatedState) => {
          setMatchState(updatedState);
        });

        socket.on('schedule-update', ({ tournamentSchedule }) => {
          setMatchState((prev) => (prev ? { ...prev, tournamentSchedule } : prev));
        });
        socket.on('viewer-count', (count) => {
          setViewerCount(count);
        });
        socket.on('voice-chunk', (audioDataUrl) => {
          if (audioDataUrl && manualAudioRef.current && manualAudioElRef.current) {
            manualAudioElRef.current.src = audioDataUrl;
            manualAudioElRef.current.play().catch(() => {});
          }
        });
      } catch (err) {
        console.error(err);
        setError('Failed to connect to live room');
        setLoading(false);
      }
    };

    loadRoom();

    return () => {
      cancelled = true;
      if (socket) socket.disconnect();
    };
  }, [roomCode, status]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <Navbar />
        <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-500">
          Checking authentication...
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <Navbar />
        <div className="max-w-md mx-auto px-4 py-12">
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 text-center space-y-4">
            <Radio className="w-10 h-10 text-red-500 mx-auto" />
            <h1 className="text-xl font-bold">Login Required to Join Room {roomCode}</h1>
            <p className="text-sm text-slate-500">
              Please sign in with Google or your ID &amp; Password to watch this live match.
            </p>
            <button
              onClick={() => router.push('/login')}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <LogIn className="w-4 h-4" />
              Login to Join
            </button>
          </div>
        </div>
      </div>
    );
  }

  const viewerTabs = [
    { id: 'scorer', label: 'Scorer', active: viewerTab === 'scorer', onClick: () => setViewerTab('scorer') },
    { id: 'scoreboard', label: 'Scoreboard', active: viewerTab === 'scoreboard', onClick: () => setViewerTab('scoreboard') },
    ...(matchState?.matchMode === 'tournament'
      ? [
          { id: 'schedule', label: 'Schedule', active: viewerTab === 'schedule', onClick: () => setViewerTab('schedule') },
          { id: 'table', label: 'Matches & Table', active: viewerTab === 'table', onClick: () => setViewerTab('table') },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-gray-100 pb-10">
      <Navbar viewerTabs={viewerTabs} />

      <div className="bg-green-900 text-white px-3 sm:px-6 py-2.5 shadow-inner">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5 bg-red-600 text-white font-bold px-2 py-0.5 rounded-full text-xs animate-pulse">
              <Radio className="w-3 h-3" />
              LIVE SPECTATOR
            </span>
            <span className="font-semibold">
              Room: <span className="font-mono bg-white/15 px-2 py-0.5 rounded">{roomCode}</span>
            </span>
            {room?.hostName && (
              <span className="hidden sm:inline text-green-200">Host: {room.hostName}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-green-200 mr-1">
              <Users className="w-3.5 h-3.5" />
              {viewerCount} watching
            </span>
            <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewerTab('scorer')}
              className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                viewerTab === 'scorer' ? 'bg-amber-500 text-white' : 'bg-green-800 text-green-100 hover:bg-green-700'
              }`}
            >
              Scorer
            </button>
            <button
              type="button"
              onClick={() => setViewerTab('scoreboard')}
              className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                viewerTab === 'scoreboard' ? 'bg-amber-500 text-white' : 'bg-green-800 text-green-100 hover:bg-green-700'
              }`}
            >
              Scoreboard
            </button>
            {matchState?.matchMode === 'tournament' && (
              <>
                <button
                  type="button"
                  onClick={() => setViewerTab('schedule')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                    viewerTab === 'schedule' ? 'bg-amber-500 text-white' : 'bg-green-800 text-green-100 hover:bg-green-700'
                  }`}
                >
                  Schedule
                </button>
                <button
                  type="button"
                  onClick={() => setViewerTab('table')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                    viewerTab === 'table' ? 'bg-amber-500 text-white' : 'bg-green-800 text-green-100 hover:bg-green-700'
                  }`}
                >
                  Matches &amp; Table
                </button>
              </>
            )}
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-3 sm:px-6 pt-5 space-y-4">
        {loading ? (
          <div className="bg-white rounded-xl shadow-md p-8 text-center text-gray-600">
            Connecting to room <span className="font-mono font-bold">{roomCode}</span>...
          </div>
        ) : error ? (
          <div className="bg-white rounded-xl shadow-md p-8 text-center space-y-3">
            <p className="text-red-600 font-semibold text-lg">{error}</p>
            <Link
              href="/"
              className="inline-block bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
            >
              Back to Home
            </Link>
          </div>
        ) : viewerTab === 'schedule' && matchState?.matchMode === 'tournament' ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
            <h2 className="font-bold text-base text-amber-700">
              {matchState.tournamentName || 'Tournament'} — Match Schedule
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(matchState.tournamentSchedule || []).map((m, idx) => {
                const hist = matchState.tournamentHistory || [];
                const pairMatches = (a1, b1, a2, b2) => {
                  const x1 = (a1 || '').trim().toLowerCase();
                  const y1 = (b1 || '').trim().toLowerCase();
                  const x2 = (a2 || '').trim().toLowerCase();
                  const y2 = (b2 || '').trim().toLowerCase();
                  return (x1 === x2 && y1 === y2) || (x1 === y2 && y1 === x2);
                };
                const occurrenceInSchedule = (matchState.tournamentSchedule || [])
                  .slice(0, idx + 1)
                  .filter((sm) => pairMatches(sm.teamA, sm.teamB, m.teamA, m.teamB)).length;
                const completedCountForPair = hist.filter(
                  (h) => !h.rematched && pairMatches(h.teamA?.name, h.teamB?.name, m.teamA, m.teamB)
                ).length;
                const isDone = completedCountForPair >= occurrenceInSchedule;
                const isLive =
                  !isDone &&
                  !matchState.completed &&
                  (matchState.scheduleMatchNo != null
                    ? Number(matchState.scheduleMatchNo) === Number(m.matchNo)
                    : occurrenceInSchedule === completedCountForPair + 1 &&
                      pairMatches(matchState.batteam, matchState.bowlteam, m.teamA, m.teamB));
                return (
                  <div
                    key={m.matchNo}
                    className={`border rounded-lg px-3 py-2.5 text-sm flex items-center justify-between gap-2 ${
                      isDone ? 'bg-green-50 border-green-300' : isLive ? 'bg-amber-50 border-amber-400' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="text-xs font-bold text-amber-600">M{m.matchNo}</span>
                    <span className="font-semibold flex-1 text-center">
                      {m.teamA} <span className="text-slate-400 font-normal">vs</span> {m.teamB}
                    </span>
                    {isDone ? (
                      <span className="bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">Completed</span>
                    ) : isLive ? (
                      <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">LIVE</span>
                    ) : (
                      <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded">Upcoming</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : viewerTab === 'table' && matchState?.matchMode === 'tournament' ? (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 mb-3">
                {matchState.tournamentName || 'Tournament'} — Points Table
              </h2>
              {(() => {
                const map = {};
                const ensure = (name) => {
                  if (!map[name]) {
                    map[name] = { name, played: 0, won: 0, lost: 0, tied: 0, points: 0, runsFor: 0, ballsFor: 0, runsAgainst: 0, ballsAgainst: 0 };
                  }
                  return map[name];
                };
                (matchState.tournamentTeams || []).forEach((t) => ensure(t));
                (matchState.tournamentHistory || []).forEach((m) => {
                  if (m.playoffStage) return;
                  const tA = ensure(m.teamA?.name || 'Team A');
                  const tB = ensure(m.teamB?.name || 'Team B');
                  tA.played += 1;
                  tB.played += 1;
                  if (m.result?.includes('Tied') || m.result?.includes('No Result')) {
                    tA.tied += 1; tB.tied += 1; tA.points += 1; tB.points += 1;
                  } else if (m.result?.startsWith(tA.name)) {
                    tA.won += 1; tA.points += 2; tB.lost += 1;
                  } else if (m.result?.startsWith(tB.name)) {
                    tB.won += 1; tB.points += 2; tA.lost += 1;
                  }
                  m.innings?.forEach((inn) => {
                    const bat = ensure(inn.battingTeam);
                    const bowl = ensure(inn.bowlingTeam);
                    const ballsFaced = inn.wickets >= (m.maxWickets || 10) ? (m.overs || 20) * 6 : inn.balls || 0;
                    bat.runsFor += inn.runs || 0; bat.ballsFor += ballsFaced;
                    bowl.runsAgainst += inn.runs || 0; bowl.ballsAgainst += ballsFaced;
                  });
                });
                const rows = Object.values(map)
                  .map((r) => {
                    const f = r.ballsFor > 0 ? (r.runsFor / r.ballsFor) * 6 : 0;
                    const a = r.ballsAgainst > 0 ? (r.runsAgainst / r.ballsAgainst) * 6 : 0;
                    return { ...r, nrr: f - a };
                  })
                  .sort((a, b) => b.points - a.points || b.nrr - a.nrr || b.won - a.won);
                return (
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
                        {rows.map((r) => (
                          <tr key={r.name}>
                            <td className="py-2 px-3 font-semibold">{r.name}</td>
                            <td className="py-2 px-3 text-center">{r.played}</td>
                            <td className="py-2 px-3 text-center text-green-600 font-medium">{r.won}</td>
                            <td className="py-2 px-3 text-center text-red-500">{r.lost}</td>
                            <td className="py-2 px-3 text-center">{r.tied}</td>
                            <td className="py-2 px-3 text-center font-bold">{r.points}</td>
                            <td className={`py-2 px-3 text-center font-mono text-xs font-semibold ${r.nrr >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                              {r.nrr >= 0 ? `+${r.nrr.toFixed(3)}` : r.nrr.toFixed(3)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>

            {/* Orange Cap & Purple Cap */}
            {(() => {
              const batMap = {};
              const bowlMap = {};
              (matchState.tournamentHistory || []).forEach((m) => {
                m.innings?.forEach((inn) => {
                  inn.battingCard?.forEach((b) => {
                    if (!batMap[b.name]) batMap[b.name] = { name: b.name, team: inn.battingTeam, runs: 0 };
                    batMap[b.name].runs += b.runs || 0;
                  });
                  inn.bowlingCard?.forEach((bw) => {
                    if (!bowlMap[bw.name]) bowlMap[bw.name] = { name: bw.name, team: inn.bowlingTeam, wickets: 0 };
                    bowlMap[bw.name].wickets += bw.wickets || 0;
                  });
                });
              });
              const topBat = Object.values(batMap).filter((p) => p.runs > 0).sort((a, b) => b.runs - a.runs).slice(0, 5);
              const topBowl = Object.values(bowlMap).filter((p) => p.wickets > 0).sort((a, b) => b.wickets - a.wickets).slice(0, 5);
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-orange-600 mb-3">Orange Cap (Most Runs)</h3>
                    {topBat.length === 0 ? (
                      <p className="text-xs text-slate-400">No batting stats recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {topBat.map((p, idx) => (
                          <div key={p.name} className="flex items-center justify-between text-sm py-1 border-b border-slate-100 last:border-0">
                            <div>
                              <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                              <Link href={`/player/${encodeURIComponent(p.name)}?viewer=1`} className="font-semibold hover:underline">
                                {p.name}
                              </Link>
                              <span className="text-xs text-slate-400 ml-1.5">({p.team})</span>
                            </div>
                            <span className="font-bold text-orange-600">{p.runs} runs</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-purple-600 mb-3">Purple Cap (Most Wickets)</h3>
                    {topBowl.length === 0 ? (
                      <p className="text-xs text-slate-400">No bowling stats recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {topBowl.map((p, idx) => (
                          <div key={p.name} className="flex items-center justify-between text-sm py-1 border-b border-slate-100 last:border-0">
                            <div>
                              <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                              <Link href={`/player/${encodeURIComponent(p.name)}?viewer=1`} className="font-semibold hover:underline">
                                {p.name}
                              </Link>
                              <span className="text-xs text-slate-400 ml-1.5">({p.team})</span>
                            </div>
                            <span className="font-bold text-purple-600">{p.wickets} wkts</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Tournament Matches */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                Tournament Matches ({(matchState.tournamentHistory || []).length})
              </h3>
              {(matchState.tournamentHistory || []).length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-3">No completed tournament matches yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {matchState.tournamentHistory.map((m) => (
                    <div key={m.id} className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2">
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>{m.format} • {m.venue}</span>
                        <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {m.innings?.map((inn, i) => (
                          <div key={i} className="bg-white rounded-md px-3 py-1.5 border border-slate-200 flex justify-between text-sm">
                            <span className="font-semibold">{inn.battingTeam}</span>
                            <span className="font-bold">{inn.runs}/{inn.wickets}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-green-700">{m.result}</span>
                        {m.manOfTheMatch && <span className="text-amber-700 font-medium">MoM: {m.manOfTheMatch}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : viewerTab === 'scoreboard' && matchState?.fullInnings ? (
          <div className="space-y-4">
            <div className="flex gap-2">
              {matchState.fullInnings.map((inItem, idx) => (
                <button
                  key={idx}
                  onClick={() => setScoreboardTab(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    scoreboardTab === idx
                      ? 'bg-green-600 text-white border-green-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {inItem.battingTeam} ({inItem.runs}/{inItem.wickets})
                </button>
              ))}
            </div>
            {(() => {
              const inn = matchState.fullInnings[scoreboardTab] || matchState.fullInnings[0];
              if (!inn) return null;
              return (
                <div className="space-y-4">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-slate-800 text-white px-4 py-2.5 flex items-center justify-between text-sm font-bold">
                      <span>{inn.battingTeam} Batting</span>
                      <span>{inn.runs}/{inn.wickets} ({Math.floor(inn.balls / 6)}.{inn.balls % 6} ov)</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b">
                          <tr>
                            <th className="py-2 px-3">Batter</th>
                            <th className="py-2 px-3">Dismissal</th>
                            <th className="py-2 px-3 text-right">R</th>
                            <th className="py-2 px-3 text-right">B</th>
                            <th className="py-2 px-3 text-right">4s</th>
                            <th className="py-2 px-3 text-right">6s</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inn.battingCard?.map((b, i) => (
                            <tr key={i}>
                              <td className="py-2 px-3 font-semibold">
                                <Link href={`/player/${encodeURIComponent(b.name)}?viewer=1`} className="hover:underline">
                                  {b.name}
                                </Link>
                              </td>
                              <td className="py-2 px-3 text-xs text-slate-500">{b.status === 'not out' ? 'not out' : b.dismissal}</td>
                              <td className="py-2 px-3 text-right font-bold">{b.runs}</td>
                              <td className="py-2 px-3 text-right">{b.balls}</td>
                              <td className="py-2 px-3 text-right">{b.fours}</td>
                              <td className="py-2 px-3 text-right">{b.sixes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-slate-800 text-white px-4 py-2.5 text-sm font-bold">{inn.bowlingTeam} Bowling</div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b">
                          <tr>
                            <th className="py-2 px-3">Bowler</th>
                            <th className="py-2 px-3 text-right">O</th>
                            <th className="py-2 px-3 text-right">M</th>
                            <th className="py-2 px-3 text-right">R</th>
                            <th className="py-2 px-3 text-right">W</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inn.bowlingCard?.map((bw, i) => (
                            <tr key={i}>
                              <td className="py-2 px-3 font-semibold">
                                <Link href={`/player/${encodeURIComponent(bw.name)}?viewer=1`} className="hover:underline">
                                  {bw.name}
                                </Link>
                              </td>
                              <td className="py-2 px-3 text-right">{Math.floor(bw.balls / 6)}.{bw.balls % 6}</td>
                              <td className="py-2 px-3 text-right">{bw.maidens}</td>
                              <td className="py-2 px-3 text-right">{bw.runs}</td>
                              <td className="py-2 px-3 text-right font-bold">{bw.wickets}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <>
            <MainScore
              totalruns={matchState?.totalruns ?? 0}
              wickets={matchState?.wickets ?? 0}
              over={matchState?.over ?? 0}
              overballs={matchState?.overballs ?? 0}
              batteam={matchState?.batteam ?? 'Team A'}
              bowlteam={matchState?.bowlteam ?? 'Team B'}
              finover={matchState?.finover ?? 6}
              netrunrate={matchState?.netrunrate ?? 0}
              inning={matchState?.inning ?? '1st INNING'}
              playoffStage={matchState?.playoffStage}
            />

            {matchState?.target && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2 mb-3">
                <span>Target: <strong>{matchState.target}</strong></span>
                {matchState?.status !== 'completed' && (
                  <span>
                    Need <strong>{Math.max(0, matchState.target - (matchState.totalruns ?? 0))}</strong> runs in{' '}
                    <strong>{Math.max(0, (matchState.finover ?? 20) * 6 - (matchState.balls ?? 0))}</strong> balls
                  </span>
                )}
              </div>
            )}

            <Score
              bat1={matchState?.bat1 ?? 'Batsman 1'}
              bat2={matchState?.bat2 ?? 'Batsman 2'}
              bowl={matchState?.bowl ?? 'Bowler 1'}
              player1runs={matchState?.player1runs ?? 0}
              player1balls={matchState?.player1balls ?? 0}
              player1fours={matchState?.player1fours ?? 0}
              player1sixs={matchState?.player1sixs ?? 0}
              player1sr={matchState?.player1sr ?? 0}
              player2runs={matchState?.player2runs ?? 0}
              player2balls={matchState?.player2balls ?? 0}
              player2fours={matchState?.player2fours ?? 0}
              player2sixs={matchState?.player2sixs ?? 0}
              player2sr={matchState?.player2sr ?? 0}
              playertf={matchState?.playertf ?? true}
              bowlerruns={matchState?.bowlerruns ?? 0}
              bowlerwickets={matchState?.bowlerwickets ?? 0}
              bowlerballs={matchState?.bowlerballs ?? 0}
            />

            <ThisOver divs={matchState?.divs ?? []} over={matchState?.over ?? 0} />

            {matchState?.status === 'innings_break' && (
              <div className="bg-amber-50 border-2 border-amber-400 text-amber-900 rounded-xl p-4 text-center font-bold text-sm">
                1st Innings Ended — Target: {matchState.target}
              </div>
            )}

            {matchState?.status === 'completed' && (
              <div className="bg-green-50 border-2 border-green-500 text-green-900 rounded-xl p-4 text-center font-bold text-sm space-y-1">
                {matchState.playoffStage ? (
                  <>
                    <div className="text-base font-extrabold text-amber-700">
                      {matchState.result?.split(' won ')[0]} won the {matchState.playoffStage}!
                    </div>
                    <div className="text-xs text-green-700">{matchState.result}</div>
                  </>
                ) : (
                  <div>Match Ended — {matchState.result}</div>
                )}
              </div>
            )}

            {/* Live Commentary for Viewers */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3 mt-4">
              <div className="flex items-center justify-between">
                <audio ref={manualAudioElRef} className="hidden" />
                <h3 className="text-xs font-bold uppercase text-slate-500">Live Commentary</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setManualAudioEnabled((v) => {
                        const next = !v;
                        if (next && manualAudioElRef.current) {
                          manualAudioElRef.current.src =
                            'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
                          manualAudioElRef.current.play().catch(() => {});
                        }
                        return next;
                      });
                    }}
                    className={`text-xs font-bold px-3 py-1 rounded-full border transition ${
                      manualAudioEnabled
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {manualAudioEnabled ? '🎙️ Manual Commentary ON' : '🎙️ Manual Commentary OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioEnabled((v) => !v)}
                    className={`text-xs font-bold px-3 py-1 rounded-full border transition ${
                      audioEnabled
                        ? 'bg-green-600 text-white border-green-600'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {audioEnabled ? '🔊 AI Commentary ON' : '🔇 AI Commentary OFF'}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto text-sm">
                {(matchState?.commentary || []).length === 0 ? (
                  <p className="text-slate-400 text-xs">Waiting for commentary...</p>
                ) : viewerTab === 'schedule' && matchState?.matchMode === 'tournament' ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
            <h2 className="font-bold text-base text-amber-700">
              {matchState.tournamentName || 'Tournament'} — Match Schedule
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(matchState.tournamentSchedule || []).map((m, idx) => {
                const hist = matchState.tournamentHistory || [];
                const pairMatches = (a1, b1, a2, b2) => {
                  const x1 = (a1 || '').trim().toLowerCase();
                  const y1 = (b1 || '').trim().toLowerCase();
                  const x2 = (a2 || '').trim().toLowerCase();
                  const y2 = (b2 || '').trim().toLowerCase();
                  return (x1 === x2 && y1 === y2) || (x1 === y2 && y1 === x2);
                };
                const occurrenceInSchedule = (matchState.tournamentSchedule || [])
                  .slice(0, idx + 1)
                  .filter((sm) => pairMatches(sm.teamA, sm.teamB, m.teamA, m.teamB)).length;
                const completedCountForPair = hist.filter(
                  (h) => !h.rematched && pairMatches(h.teamA?.name, h.teamB?.name, m.teamA, m.teamB)
                ).length;
                const isDone = completedCountForPair >= occurrenceInSchedule;
                const isLive =
                  !isDone &&
                  !matchState.completed &&
                  (matchState.scheduleMatchNo != null
                    ? Number(matchState.scheduleMatchNo) === Number(m.matchNo)
                    : occurrenceInSchedule === completedCountForPair + 1 &&
                      pairMatches(matchState.batteam, matchState.bowlteam, m.teamA, m.teamB));
                return (
                  <div
                    key={m.matchNo}
                    className={`border rounded-lg px-3 py-2.5 text-sm flex items-center justify-between gap-2 ${
                      isDone ? 'bg-green-50 border-green-300' : isLive ? 'bg-amber-50 border-amber-400' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="text-xs font-bold text-amber-600">M{m.matchNo}</span>
                    <span className="font-semibold flex-1 text-center">
                      {m.teamA} <span className="text-slate-400 font-normal">vs</span> {m.teamB}
                    </span>
                    {isDone ? (
                      <span className="bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">Completed</span>
                    ) : isLive ? (
                      <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">LIVE</span>
                    ) : (
                      <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded">Upcoming</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : viewerTab === 'table' && matchState?.matchMode === 'tournament' ? (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 mb-3">
                {matchState.tournamentName || 'Tournament'} — Points Table
              </h2>
              {(() => {
                const map = {};
                const ensure = (name) => {
                  if (!map[name]) {
                    map[name] = { name, played: 0, won: 0, lost: 0, tied: 0, points: 0, runsFor: 0, ballsFor: 0, runsAgainst: 0, ballsAgainst: 0 };
                  }
                  return map[name];
                };
                (matchState.tournamentTeams || []).forEach((t) => ensure(t));
                (matchState.tournamentHistory || []).forEach((m) => {
                  if (m.playoffStage) return;
                  const tA = ensure(m.teamA?.name || 'Team A');
                  const tB = ensure(m.teamB?.name || 'Team B');
                  tA.played += 1;
                  tB.played += 1;
                  if (m.result?.includes('Tied') || m.result?.includes('No Result')) {
                    tA.tied += 1; tB.tied += 1; tA.points += 1; tB.points += 1;
                  } else if (m.result?.startsWith(tA.name)) {
                    tA.won += 1; tA.points += 2; tB.lost += 1;
                  } else if (m.result?.startsWith(tB.name)) {
                    tB.won += 1; tB.points += 2; tA.lost += 1;
                  }
                  m.innings?.forEach((inn) => {
                    const bat = ensure(inn.battingTeam);
                    const bowl = ensure(inn.bowlingTeam);
                    const ballsFaced = inn.wickets >= (m.maxWickets || 10) ? (m.overs || 20) * 6 : inn.balls || 0;
                    bat.runsFor += inn.runs || 0; bat.ballsFor += ballsFaced;
                    bowl.runsAgainst += inn.runs || 0; bowl.ballsAgainst += ballsFaced;
                  });
                });
                const rows = Object.values(map)
                  .map((r) => {
                    const f = r.ballsFor > 0 ? (r.runsFor / r.ballsFor) * 6 : 0;
                    const a = r.ballsAgainst > 0 ? (r.runsAgainst / r.ballsAgainst) * 6 : 0;
                    return { ...r, nrr: f - a };
                  })
                  .sort((a, b) => b.points - a.points || b.nrr - a.nrr || b.won - a.won);
                return (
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
                        {rows.map((r) => (
                          <tr key={r.name}>
                            <td className="py-2 px-3 font-semibold">{r.name}</td>
                            <td className="py-2 px-3 text-center">{r.played}</td>
                            <td className="py-2 px-3 text-center text-green-600 font-medium">{r.won}</td>
                            <td className="py-2 px-3 text-center text-red-500">{r.lost}</td>
                            <td className="py-2 px-3 text-center">{r.tied}</td>
                            <td className="py-2 px-3 text-center font-bold">{r.points}</td>
                            <td className={`py-2 px-3 text-center font-mono text-xs font-semibold ${r.nrr >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                              {r.nrr >= 0 ? `+${r.nrr.toFixed(3)}` : r.nrr.toFixed(3)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>

            {/* Orange Cap & Purple Cap */}
            {(() => {
              const batMap = {};
              const bowlMap = {};
              (matchState.tournamentHistory || []).forEach((m) => {
                m.innings?.forEach((inn) => {
                  inn.battingCard?.forEach((b) => {
                    if (!batMap[b.name]) batMap[b.name] = { name: b.name, team: inn.battingTeam, runs: 0 };
                    batMap[b.name].runs += b.runs || 0;
                  });
                  inn.bowlingCard?.forEach((bw) => {
                    if (!bowlMap[bw.name]) bowlMap[bw.name] = { name: bw.name, team: inn.bowlingTeam, wickets: 0 };
                    bowlMap[bw.name].wickets += bw.wickets || 0;
                  });
                });
              });
              const topBat = Object.values(batMap).filter((p) => p.runs > 0).sort((a, b) => b.runs - a.runs).slice(0, 5);
              const topBowl = Object.values(bowlMap).filter((p) => p.wickets > 0).sort((a, b) => b.wickets - a.wickets).slice(0, 5);
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-orange-600 mb-3">Orange Cap (Most Runs)</h3>
                    {topBat.length === 0 ? (
                      <p className="text-xs text-slate-400">No batting stats recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {topBat.map((p, idx) => (
                          <div key={p.name} className="flex items-center justify-between text-sm py-1 border-b border-slate-100 last:border-0">
                            <div>
                              <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                              <Link href={`/player/${encodeURIComponent(p.name)}?viewer=1`} className="font-semibold hover:underline">
                                {p.name}
                              </Link>
                              <span className="text-xs text-slate-400 ml-1.5">({p.team})</span>
                            </div>
                            <span className="font-bold text-orange-600">{p.runs} runs</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-purple-600 mb-3">Purple Cap (Most Wickets)</h3>
                    {topBowl.length === 0 ? (
                      <p className="text-xs text-slate-400">No bowling stats recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {topBowl.map((p, idx) => (
                          <div key={p.name} className="flex items-center justify-between text-sm py-1 border-b border-slate-100 last:border-0">
                            <div>
                              <span className="font-bold text-slate-400 mr-2">#{idx + 1}</span>
                              <Link href={`/player/${encodeURIComponent(p.name)}?viewer=1`} className="font-semibold hover:underline">
                                {p.name}
                              </Link>
                              <span className="text-xs text-slate-400 ml-1.5">({p.team})</span>
                            </div>
                            <span className="font-bold text-purple-600">{p.wickets} wkts</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Tournament Matches */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
                Tournament Matches ({(matchState.tournamentHistory || []).length})
              </h3>
              {(matchState.tournamentHistory || []).length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-3">No completed tournament matches yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {matchState.tournamentHistory.map((m) => (
                    <div key={m.id} className="border border-slate-200 rounded-lg p-3 bg-slate-50 space-y-2">
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>{m.format} • {m.venue}</span>
                        <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {m.innings?.map((inn, i) => (
                          <div key={i} className="bg-white rounded-md px-3 py-1.5 border border-slate-200 flex justify-between text-sm">
                            <span className="font-semibold">{inn.battingTeam}</span>
                            <span className="font-bold">{inn.runs}/{inn.wickets}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-green-700">{m.result}</span>
                        {m.manOfTheMatch && <span className="text-amber-700 font-medium">MoM: {m.manOfTheMatch}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : viewerTab === 'scoreboard' && matchState?.fullInnings ? (
          <div className="space-y-4">
            <div className="flex gap-2">
              {matchState.fullInnings.map((inItem, idx) => (
                <button
                  key={idx}
                  onClick={() => setScoreboardTab(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    scoreboardTab === idx
                      ? 'bg-green-600 text-white border-green-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {inItem.battingTeam} ({inItem.runs}/{inItem.wickets})
                </button>
              ))}
            </div>
            {(() => {
              const inn = matchState.fullInnings[scoreboardTab] || matchState.fullInnings[0];
              if (!inn) return null;
              return (
                <div className="space-y-4">
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-slate-800 text-white px-4 py-2.5 flex items-center justify-between text-sm font-bold">
                      <span>{inn.battingTeam} Batting</span>
                      <span>{inn.runs}/{inn.wickets} ({Math.floor(inn.balls / 6)}.{inn.balls % 6} ov)</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b">
                          <tr>
                            <th className="py-2 px-3">Batter</th>
                            <th className="py-2 px-3">Dismissal</th>
                            <th className="py-2 px-3 text-right">R</th>
                            <th className="py-2 px-3 text-right">B</th>
                            <th className="py-2 px-3 text-right">4s</th>
                            <th className="py-2 px-3 text-right">6s</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inn.battingCard?.map((b, i) => (
                            <tr key={i}>
                              <td className="py-2 px-3 font-semibold">
                                <Link href={`/player/${encodeURIComponent(b.name)}?viewer=1`} className="hover:underline">
                                  {b.name}
                                </Link>
                              </td>
                              <td className="py-2 px-3 text-xs text-slate-500">{b.status === 'not out' ? 'not out' : b.dismissal}</td>
                              <td className="py-2 px-3 text-right font-bold">{b.runs}</td>
                              <td className="py-2 px-3 text-right">{b.balls}</td>
                              <td className="py-2 px-3 text-right">{b.fours}</td>
                              <td className="py-2 px-3 text-right">{b.sixes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-slate-800 text-white px-4 py-2.5 text-sm font-bold">{inn.bowlingTeam} Bowling</div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b">
                          <tr>
                            <th className="py-2 px-3">Bowler</th>
                            <th className="py-2 px-3 text-right">O</th>
                            <th className="py-2 px-3 text-right">M</th>
                            <th className="py-2 px-3 text-right">R</th>
                            <th className="py-2 px-3 text-right">W</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inn.bowlingCard?.map((bw, i) => (
                            <tr key={i}>
                              <td className="py-2 px-3 font-semibold">
                                <Link href={`/player/${encodeURIComponent(bw.name)}?viewer=1`} className="hover:underline">
                                  {bw.name}
                                </Link>
                              </td>
                              <td className="py-2 px-3 text-right">{Math.floor(bw.balls / 6)}.{bw.balls % 6}</td>
                              <td className="py-2 px-3 text-right">{bw.maidens}</td>
                              <td className="py-2 px-3 text-right">{bw.runs}</td>
                              <td className="py-2 px-3 text-right font-bold">{bw.wickets}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
                  matchState.commentary.map((c) => (
                    <div key={c.id} className="flex items-start gap-2 py-1 border-b border-slate-100 last:border-0">
                      <span className="font-mono text-xs font-bold bg-slate-100 px-1.5 py-0.5 rounded">{c.label}</span>
                      <span className="text-slate-700">{c.text}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
