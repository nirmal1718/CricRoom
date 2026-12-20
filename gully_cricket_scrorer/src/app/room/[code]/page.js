'use client';

import React, { useEffect, useState } from 'react';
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
  const [viewerTab, setViewerTab] = useState('scorer'); // 'scorer' | 'scoreboard' | 'schedule' | 'table'
  const [scoreboardTab, setScoreboardTab] = useState(0);
  const lastSpokenIdRef = React.useRef('');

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

        socket = io({ path: '/api/socket' });
        socket.on('connect', () => {
          socket.emit('join-room', roomCode);
        });
        socket.on('score-update', (updatedState) => {
          setMatchState(updatedState);
        });
        socket.on('viewer-count', (count) => {
          setViewerCount(count);
        });
        socket.on('voice-chunk', (audioDataUrl) => {
          if (audioDataUrl) {
            const audio = new Audio(audioDataUrl);
            audio.play().catch(() => {});
          }
        });
        socket.on('viewer-count', (count) => {
          setViewerCount(count);
        });
        socket.on('voice-chunk', (audioDataUrl) => {
          if (audioDataUrl) {
            const audio = new Audio(audioDataUrl);
            audio.play().catch(() => {});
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

  return (
    <div className="min-h-screen bg-gray-100 pb-10">
      <Navbar />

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

          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-green-200 mr-1">
              <Users className="w-3.5 h-3.5" />
              {viewerCount} watching
            </span>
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
              {(matchState.tournamentSchedule || []).map((m) => {
                const hist = matchState.tournamentHistory || [];
                const isDone = hist.some(
                  (h) =>
                    (h.teamA?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase() &&
                      h.teamB?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
                    (h.teamA?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase() &&
                      h.teamB?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase())
                );
                const isLive =
                  (matchState.batteam === m.teamA && matchState.bowlteam === m.teamB) ||
                  (matchState.batteam === m.teamB && matchState.bowlteam === m.teamA);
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
                  const tA = ensure(m.teamA?.name || 'Team A');
                  const tB = ensure(m.teamB?.name || 'Team B');
                  tA.played += 1;
                  tB.played += 1;
                  if (m.result?.includes('Tied')) {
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
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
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
                                <Link href={`/player/${encodeURIComponent(b.name)}`} className="hover:underline">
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
                                <Link href={`/player/${encodeURIComponent(bw.name)}`} className="hover:underline">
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
              <div className="bg-green-50 border-2 border-green-500 text-green-900 rounded-xl p-4 text-center font-bold text-sm">
                Match Ended — {matchState.result}
              </div>
            )}

            {/* Live Commentary for Viewers */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3 mt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase text-slate-500">Live Commentary</h3>
                <button
                  type="button"
                  onClick={() => setAudioEnabled((v) => !v)}
                  className={`text-xs font-bold px-3 py-1 rounded-full border transition ${
                    audioEnabled
                      ? 'bg-green-600 text-white border-green-600'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {audioEnabled ? '🔊 Listen ON' : '🔇 Listen OFF'}
                </button>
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
              {(matchState.tournamentSchedule || []).map((m) => {
                const hist = matchState.tournamentHistory || [];
                const isDone = hist.some(
                  (h) =>
                    (h.teamA?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase() &&
                      h.teamB?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
                    (h.teamA?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase() &&
                      h.teamB?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase())
                );
                const isLive =
                  (matchState.batteam === m.teamA && matchState.bowlteam === m.teamB) ||
                  (matchState.batteam === m.teamB && matchState.bowlteam === m.teamA);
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
                  const tA = ensure(m.teamA?.name || 'Team A');
                  const tB = ensure(m.teamB?.name || 'Team B');
                  tA.played += 1;
                  tB.played += 1;
                  if (m.result?.includes('Tied')) {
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
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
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
                                <Link href={`/player/${encodeURIComponent(b.name)}`} className="hover:underline">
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
                                <Link href={`/player/${encodeURIComponent(bw.name)}`} className="hover:underline">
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
