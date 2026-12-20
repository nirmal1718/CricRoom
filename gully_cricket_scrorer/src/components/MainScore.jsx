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
}) => {
  return (
    <div className="bg-green-500 text-white rounded-xl shadow-md p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="bg-green-700/80 text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wide">
            {inning}
          </span>
          <span className="text-xs sm:text-sm text-green-100 font-medium">
            {batteam} vs {bowlteam}
          </span>
        </div>
        <span className="text-xs sm:text-sm bg-white/20 px-2.5 py-1 rounded-md font-semibold">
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
