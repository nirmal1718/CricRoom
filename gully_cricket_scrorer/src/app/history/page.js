'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { getMatchHistory } from '@/lib/cricketStore';
import { formatOvers } from '@/lib/cricketEngine';
import { Calendar, Trash2 } from 'lucide-react';

export default function NormalHistoryPage() {
  const [hydrated, setHydrated] = useState(false);
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    const all = getMatchHistory();
    setMatches(all.filter((m) => m.matchMode !== 'tournament'));
    setHydrated(true);
  }, []);

  const handleClearNormalHistory = () => {
    const remaining = getMatchHistory().filter((m) => m.matchMode === 'tournament');
    localStorage.setItem('cric_mgmt_matches_v1', JSON.stringify(remaining));
    setMatches([]);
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
      <main className="w-full px-4 sm:px-8 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Calendar className="w-6 h-6 text-green-600" />
              Match History
            </h1>
            <p className="text-sm text-slate-500">All completed normal matches.</p>
          </div>
          {matches.length > 0 && (
            <button
              onClick={handleClearNormalHistory}
              className="text-xs text-red-600 hover:bg-red-50 border border-red-200 px-3 py-1.5 rounded-md flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear History
            </button>
          )}
        </div>

        {matches.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-slate-400 border border-slate-200 text-sm">
            No completed normal matches yet.
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                  <span>{m.format} • {m.venue}</span>
                  <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                  {m.innings?.map((inn, i) => (
                    <div key={i} className="bg-slate-50 rounded-md px-3 py-2 border border-slate-200 flex items-center justify-between">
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
      </main>
    </div>
  );
}
