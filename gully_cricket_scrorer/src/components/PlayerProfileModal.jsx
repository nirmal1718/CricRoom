'use client';

import React, { useMemo } from 'react';
import { X, User } from 'lucide-react';
import { getMatchHistory, getActiveMatch } from '@/lib/cricketStore';
import { calcSR, calcEcon, formatOvers } from '@/lib/cricketEngine';

export default function PlayerProfileModal({ playerName, onClose }) {
  const stats = useMemo(() => {
    if (!playerName) return null;
    const history = getMatchHistory();
    const active = getActiveMatch();
    const allMatches = active ? [active, ...history.filter((m) => m.id !== active.id)] : history;

    let matches = 0;
    let runs = 0;
    let balls = 0;
    let fours = 0;
    let sixes = 0;
    let wickets = 0;
    let ballsBowled = 0;
    let runsConceded = 0;

    allMatches.forEach((m) => {
      let playedInMatch = false;
      m.innings?.forEach((inn) => {
        const bat = inn.battingCard?.find((b) => b.name === playerName);
        if (bat) {
          playedInMatch = true;
          runs += bat.runs || 0;
          balls += bat.balls || 0;
          fours += bat.fours || 0;
          sixes += bat.sixes || 0;
        }
        const bowl = inn.bowlingCard?.find((bw) => bw.name === playerName);
        if (bowl) {
          playedInMatch = true;
          wickets += bowl.wickets || 0;
          ballsBowled += bowl.balls || 0;
          runsConceded += bowl.runs || 0;
        }
      });
      if (playedInMatch) matches += 1;
    });

    return { matches, runs, balls, fours, sixes, wickets, ballsBowled, runsConceded };
  }, [playerName]);

  if (!playerName || !stats) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-green-100 text-green-700 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">{playerName}</h3>
              <p className="text-xs text-slate-500">Player Career Profile</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] uppercase font-bold text-slate-400">Matches</div>
            <div className="text-xl font-extrabold text-slate-800">{stats.matches}</div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-xl p-3">
            <div className="text-[11px] uppercase font-bold text-green-700">Runs</div>
            <div className="text-xl font-extrabold text-green-700">{stats.runs}</div>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
            <div className="text-[11px] uppercase font-bold text-purple-700">Wickets</div>
            <div className="text-xl font-extrabold text-purple-700">{stats.wickets}</div>
          </div>
        </div>

        <div className="space-y-2 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200">
          <div className="flex justify-between">
            <span>Batting (Balls / 4s / 6s)</span>
            <strong className="text-slate-800">
              {stats.balls} / {stats.fours} / {stats.sixes} (SR: {calcSR(stats.runs, stats.balls)})
            </strong>
          </div>
          <div className="flex justify-between">
            <span>Bowling (Overs / Runs / Econ)</span>
            <strong className="text-slate-800">
              {formatOvers(stats.ballsBowled)} / {stats.runsConceded} (Econ: {calcEcon(stats.runsConceded, stats.ballsBowled)})
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
