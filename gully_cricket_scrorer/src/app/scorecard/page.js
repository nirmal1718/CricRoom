'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import PlayerProfileModal from '@/components/PlayerProfileModal';
import { getActiveMatch, getMatchHistory } from '@/lib/cricketStore';
import { formatOvers, calcSR, calcEcon } from '@/lib/cricketEngine';
import { ClipboardList, ArrowLeft } from 'lucide-react';

export default function ScorecardPage() {
  const [hydrated, setHydrated] = useState(false);
  const [match, setMatch] = useState(null);
  const [tab, setTab] = useState(0);
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const matchId = params.get('matchId');
    if (matchId) {
      const found = getMatchHistory().find((m) => String(m.id) === String(matchId));
      if (found) {
        setMatch(found);
        setTab(0);
        setHydrated(true);
        return;
      }
    }
    const active = getActiveMatch();
    if (active) {
      setMatch(active);
      setTab(active.currentInningsIndex || 0);
    }
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <Navbar />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 py-12 text-center space-y-4">
          <ClipboardList className="w-12 h-12 mx-auto text-slate-300" />
          <h1 className="text-xl font-bold">No Active Match Scorecard</h1>
          <p className="text-sm text-slate-500">Start a match on the Scorer page to view the live scorecard here.</p>
          <Link href="/" className="inline-flex items-center gap-1.5 bg-green-600 text-white px-4 py-2 rounded-md text-sm font-semibold">
            <ArrowLeft className="w-4 h-4" />
            Go to Scorer
          </Link>
        </main>
      </div>
    );
  }

  const inn = match.innings?.[tab] || match.innings?.[0];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Navbar />
      <main className="w-full px-4 sm:px-8 py-6 space-y-5">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 uppercase font-semibold">
              {match.format} • {match.venue} • Toss: {match.tossWinner} ({match.tossDecision})
            </div>
            <h1 className="text-xl font-bold mt-0.5">
              {match.teamA?.name} vs {match.teamB?.name}
            </h1>
            {match.result && <div className="text-sm font-bold text-green-700 mt-1">{match.result}</div>}
          </div>

          <div className="flex gap-2">
            {match.innings?.map((inItem, idx) => (
              <button
                key={idx}
                onClick={() => setTab(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  tab === idx
                    ? 'bg-green-600 text-white border-green-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {inItem.battingTeam} ({inItem.runs}/{inItem.wickets})
              </button>
            ))}
          </div>
        </div>

        {inn && (
          <>
            {/* Batting Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-slate-800 text-white px-4 py-2.5 flex items-center justify-between">
                <span className="font-bold text-sm">{inn.battingTeam} Batting</span>
                <span className="font-bold text-sm">
                  {inn.runs}/{inn.wickets} ({formatOvers(inn.balls)} ov)
                </span>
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
                      <th className="py-2 px-3 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inn.battingCard.map((b, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold">
                          <Link href={`/player/${encodeURIComponent(b.name)}`} className="hover:underline">
                            {b.name}
                            {b.name === inn.striker && b.status === 'not out' ? ' *' : ''}
                          </Link>
                        </td>
                        <td className="py-2 px-3 text-xs text-slate-500">
                          {b.status === 'not out' ? 'not out' : b.dismissal}
                        </td>
                        <td className="py-2 px-3 text-right font-bold">{b.runs}</td>
                        <td className="py-2 px-3 text-right">{b.balls}</td>
                        <td className="py-2 px-3 text-right">{b.fours}</td>
                        <td className="py-2 px-3 text-right">{b.sixes}</td>
                        <td className="py-2 px-3 text-right font-mono text-xs">{calcSR(b.runs, b.balls)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-slate-50 px-4 py-2.5 text-xs text-slate-600 flex flex-wrap justify-between border-t">
                <span>
                  <strong>Extras:</strong> {inn.extras.total} (WD {inn.extras.wide}, NB {inn.extras.noball}, B {inn.extras.bye}, LB {inn.extras.legbye}, P {inn.extras.penalty})
                </span>
                <span>
                  <strong>Total:</strong> {inn.runs}/{inn.wickets} ({formatOvers(inn.balls)} Ov)
                </span>
              </div>
            </div>

            {/* Fall of Wickets */}
            {inn.fallOfWickets.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <h2 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-2">Fall of Wickets</h2>
                <div className="flex flex-wrap gap-2">
                  {inn.fallOfWickets.map((f, i) => (
                    <span key={i} className="text-xs bg-red-50 text-red-800 border border-red-200 px-2.5 py-1 rounded-md">
                      <strong>{f.runs}/{f.wicket}</strong> ({f.batsman}, {f.over} ov)
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Bowling Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-slate-800 text-white px-4 py-2.5 font-bold text-sm">
                {inn.bowlingTeam} Bowling
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b">
                    <tr>
                      <th className="py-2 px-3">Bowler</th>
                      <th className="py-2 px-3 text-right">O</th>
                      <th className="py-2 px-3 text-right">M</th>
                      <th className="py-2 px-3 text-right">R</th>
                      <th className="py-2 px-3 text-right">W</th>
                      <th className="py-2 px-3 text-right">Econ</th>
                      <th className="py-2 px-3 text-right">WD</th>
                      <th className="py-2 px-3 text-right">NB</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inn.bowlingCard.map((bw, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold">
                          <Link href={`/player/${encodeURIComponent(bw.name)}`} className="hover:underline">
                            {bw.name}
                          </Link>
                        </td>
                        <td className="py-2 px-3 text-right">{formatOvers(bw.balls)}</td>
                        <td className="py-2 px-3 text-right">{bw.maidens}</td>
                        <td className="py-2 px-3 text-right">{bw.runs}</td>
                        <td className="py-2 px-3 text-right font-bold">{bw.wickets}</td>
                        <td className="py-2 px-3 text-right font-mono text-xs">{calcEcon(bw.runs, bw.balls)}</td>
                        <td className="py-2 px-3 text-right">{bw.wides}</td>
                        <td className="py-2 px-3 text-right">{bw.noballs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
      {selectedPlayer && (
        <PlayerProfileModal playerName={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
      )}
    </div>
  );
}
