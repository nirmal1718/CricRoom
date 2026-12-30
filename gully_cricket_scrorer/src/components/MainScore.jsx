'use client';

import React from 'react';

const MainScore = ({
  totalruns = 0,
  wickets = 0,
  over = 0,
  overballs = 0,
  batteam = 'Team A',
  bowlteam = 'Team B',
  finover = 6,
  netrunrate = 0,
  inning = '1st INNING',
  playoffStage = '',
}) => {
  return (
    <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white rounded-2xl shadow-xl border border-emerald-500/30 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            {inning}
          </span>
          <span className="text-xs sm:text-sm text-slate-200 font-semibold">
            {batteam} <span className="text-slate-400 font-normal">vs</span> {bowlteam}
          </span>
        </div>
        {playoffStage && (
          <span className="bg-amber-500/90 text-white text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
            {playoffStage}
          </span>
        )}
        <span className="text-xs sm:text-sm bg-white/10 border border-white/15 px-3 py-1 rounded-lg font-semibold text-emerald-200">
          Overs: {over}.{overballs} / {finover}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-green-100 font-semibold">{batteam}</p>
          <div className="text-4xl sm:text-5xl font-extrabold tracking-tight mt-0.5">
            {totalruns}/{wickets}
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs uppercase tracking-wider text-green-100 font-semibold">Run Rate</p>
          <p className="text-xl sm:text-2xl font-bold mt-0.5">
            {Number(netrunrate || 0).toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default MainScore;
