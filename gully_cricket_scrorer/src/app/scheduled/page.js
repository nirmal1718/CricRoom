'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { getTournaments, getMatchHistory, getActiveMatch } from '@/lib/cricketStore';
import { Calendar, CheckCircle2 } from 'lucide-react';

export default function ScheduledPage() {
  const [tournaments, setTournaments] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);

  useEffect(() => {
    setTournaments(getTournaments());
    setHistory(getMatchHistory());
    setActiveMatch(getActiveMatch());
  }, []);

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

        {tournaments.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-slate-500 border border-slate-200">
            No tournament scheduled yet. Go to <strong>Scorer → Tournament</strong> to schedule matches.
          </div>
        ) : (
          tournaments.map((t) => (
            <div key={t.name} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
              <h2 className="font-bold text-base text-amber-700">{t.name}</h2>
              {!t.schedule || t.schedule.length === 0 ? (
                <p className="text-xs text-slate-400">No matches scheduled for this tournament.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {t.schedule.map((m) => {
                    const isDone = history.some(
                      (h) =>
                        !h.rematched &&
                        ((h.teamA?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase() &&
                          h.teamB?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
                          (h.teamA?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase() &&
                            h.teamB?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase()))
                    );
                    const isLive =
                      activeMatch &&
                      activeMatch.status !== 'completed' &&
                      ((activeMatch.teamA?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase() &&
                        activeMatch.teamB?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
                        (activeMatch.teamA?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase() &&
                          activeMatch.teamB?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase()));
                    return (
                      <div
                        key={m.matchNo}
                        className={`border rounded-lg px-3 py-2.5 text-sm flex items-center justify-between gap-2 ${
                          isDone ? 'bg-green-50 border-green-300' : isLive ? 'bg-amber-50 border-amber-400' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <span className="text-xs font-bold text-amber-600">Match {m.matchNo}</span>
                        <span className="font-semibold flex-1 text-center">
                          {m.teamA} <span className="text-slate-400 font-normal">vs</span> {m.teamB}
                        </span>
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
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </main>
    </div>
  );
}
