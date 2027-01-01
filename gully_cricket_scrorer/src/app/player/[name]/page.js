'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { getMatchHistory, getActiveMatch } from '@/lib/cricketStore';
import { calcSR, calcEcon, formatOvers } from '@/lib/cricketEngine';
import { ArrowLeft, User } from 'lucide-react';

export default function PlayerProfilePage() {
  const params = useParams();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const playerName = decodeURIComponent(String(params?.name || ''));

  useEffect(() => {
    setHydrated(true);
  }, []);

  const profile = useMemo(() => {
    if (!playerName) return null;
    const history = getMatchHistory();
    const active = getActiveMatch();
    let allMatches = active ? [active, ...history.filter((m) => m.id !== active.id)] : [...history];

    if (typeof window !== 'undefined') {
      try {
        const isViewer = window.location.search.includes('viewer=1');
        const rawViewer = localStorage.getItem('cric_mgmt_viewer_match_v1');
        if (rawViewer) {
          const vm = JSON.parse(rawViewer);
          if (vm?.fullInnings && (isViewer || allMatches.length === 0)) {
            const extraHist = vm.allMatchHistory || vm.tournamentHistory || [];
            const alreadyInHist = vm.matchId && extraHist.some((h) => h.id === vm.matchId);
            allMatches = alreadyInHist
              ? [...extraHist]
              : [
                  {
                    id: vm.matchId || 'viewer-live',
                    format: 'Live',
                    teamA: { name: vm.batteam || 'Team A' },
                    teamB: { name: vm.bowlteam || 'Team B' },
                    innings: vm.fullInnings,
                  },
                  ...extraHist,
                ];
          }
        }
      } catch {}
    }

    const cleanTarget = playerName;
    let matches = 0;
    let runs = 0;
    let balls = 0;
    let fours = 0;
    let sixes = 0;
    let fifties = 0;
    let hundreds = 0;
    let outs = 0;
    let highScore = 0;
    let wickets = 0;
    let ballsBowled = 0;
    let runsConceded = 0;
    const matchLogs = [];

    allMatches.forEach((m) => {
      let played = false;
      let mRuns = 0;
      let mBalls = 0;
      let mWkts = 0;
      let mOvers = '0.0';

      m.innings?.forEach((inn) => {
        const bat = inn.battingCard?.find((b) => b.name === cleanTarget);
        if (bat) {
          played = true;
          const r = bat.runs || 0;
          runs += r;
          balls += bat.balls || 0;
          fours += bat.fours || 0;
          sixes += bat.sixes || 0;
          if (r >= 100) hundreds += 1;
          else if (r >= 50) fifties += 1;
          if (bat.status === 'out') outs += 1;
          if (r > highScore) highScore = r;
          mRuns += r;
          mBalls += bat.balls || 0;
        }
        const bowl = inn.bowlingCard?.find((bw) => bw.name === cleanTarget);
        if (bowl) {
          played = true;
          wickets += bowl.wickets || 0;
          ballsBowled += bowl.balls || 0;
          runsConceded += bowl.runs || 0;
          mWkts += bowl.wickets || 0;
          mOvers = formatOvers(bowl.balls || 0);
        }
      });

      if (played) {
        matches += 1;
        matchLogs.push({
          id: m.id,
          title: `${m.teamA?.name || 'Team A'} vs ${m.teamB?.name || 'Team B'}`,
          format: m.format,
          date: m.createdAt ? new Date(m.createdAt).toLocaleDateString() : 'Live',
          mRuns,
          mBalls,
          mWkts,
          mOvers,
        });
      }
    });

    const avg = outs > 0 ? (runs / outs).toFixed(2) : runs > 0 ? `${runs}.00` : '0.00';
    return { matches, runs, balls, fours, sixes, fifties, hundreds, avg, highScore, wickets, ballsBowled, runsConceded, matchLogs };
  }, [playerName]);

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
      <main className="w-full px-4 sm:px-8 py-6 space-y-5">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-green-500/20 border-2 border-green-400 flex items-center justify-center">
            <User className="w-8 h-8 text-green-300" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">{playerName}</h1>
            <p className="text-xs text-slate-300">Player Career Profile</p>
          </div>
        </div>

        {profile && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm text-center">
                <div className="text-xs uppercase font-bold text-slate-400">Matches</div>
                <div className="text-2xl font-extrabold text-slate-800 mt-1">{profile.matches}</div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm text-center">
                <div className="text-xs uppercase font-bold text-green-600">Total Runs</div>
                <div className="text-2xl font-extrabold text-green-700 mt-1">{profile.runs}</div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm text-center">
                <div className="text-xs uppercase font-bold text-purple-600">Total Wickets</div>
                <div className="text-2xl font-extrabold text-purple-700 mt-1">{profile.wickets}</div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm text-center">
                <div className="text-xs uppercase font-bold text-amber-600">High Score</div>
                <div className="text-2xl font-extrabold text-amber-600 mt-1">{profile.highScore}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-2 text-sm">
                <h2 className="font-bold text-xs uppercase text-slate-500">Batting Summary</h2>
                <div className="flex justify-between"><span>Balls Faced</span><strong>{profile.balls}</strong></div>
                <div className="flex justify-between"><span>4s / 6s</span><strong>{profile.fours} / {profile.sixes}</strong></div>
                <div className="flex justify-between"><span>50s / 100s</span><strong>{profile.fifties} / {profile.hundreds}</strong></div>
                <div className="flex justify-between"><span>Average / Strike Rate</span><strong>{profile.avg} / {calcSR(profile.runs, profile.balls)}</strong></div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-2 text-sm">
                <h2 className="font-bold text-xs uppercase text-slate-500">Bowling Summary</h2>
                <div className="flex justify-between"><span>Overs Bowled</span><strong>{formatOvers(profile.ballsBowled)}</strong></div>
                <div className="flex justify-between"><span>Runs Conceded</span><strong>{profile.runsConceded}</strong></div>
                <div className="flex justify-between"><span>Economy</span><strong>{calcEcon(profile.runsConceded, profile.ballsBowled)}</strong></div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-xs uppercase text-slate-500">Match-by-Match History</h2>
              {profile.matchLogs.length === 0 ? (
                <p className="text-xs text-slate-400">No matches recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {profile.matchLogs.map((log) => (
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs">
                      <div>
                        <div className="font-bold text-slate-800">{log.title}</div>
                        <div className="text-slate-400">{log.format} • {log.date}</div>
                      </div>
                      <div className="flex gap-4 font-semibold">
                        <span className="text-green-700">Bat: {log.mRuns} ({log.mBalls})</span>
                        <span className="text-purple-700">Bowl: {log.mWkts}w ({log.mOvers} ov)</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
