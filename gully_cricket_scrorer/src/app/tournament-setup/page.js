'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { saveTournament, getTournaments } from '@/lib/cricketStore';
import { Trophy, Pencil } from 'lucide-react';

export default function TournamentSetupPage() {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(true);
  const [existingTourney, setExistingTourney] = useState(null);
  const [tournamentName, setTournamentName] = useState('Gully Premier League');
  const [numTeams, setNumTeams] = useState(4);
  const [matchesPerPair, setMatchesPerPair] = useState(1);
  const [tourneyTeams, setTourneyTeams] = useState(['Team 1', 'Team 2', 'Team 3', 'Team 4']);

  useEffect(() => {
    const list = getTournaments();
    if (list.length > 0) {
      const latest = list[0];
      setExistingTourney(latest);
      setTournamentName(latest.name);
      if (latest.teams?.length >= 2) {
        setNumTeams(latest.teams.length);
        setTourneyTeams(latest.teams);
      }
      setIsEditing(false);
    }
  }, []);

  const handleNumTeamsChange = (val) => {
    setNumTeams(val);
    if (val === '') return;
    const count = Math.max(2, Math.min(16, Number(val)));
    if (!Number.isNaN(count)) {
      setTourneyTeams((prev) => {
        const next = [...prev];
        while (next.length < count) next.push(`Team ${next.length + 1}`);
        return next.slice(0, count);
      });
    }
  };

  const handleScheduleMatches = (e) => {
    e.preventDefault();
    const cleanTeams = tourneyTeams.map((t, i) => t.trim() || `Team ${i + 1}`);
    const repeats = Math.max(1, Math.min(10, Number(matchesPerPair) || 1));
    const allPairs = [];
    for (let r = 0; r < repeats; r++) {
      for (let i = 0; i < cleanTeams.length; i++) {
        for (let j = i + 1; j < cleanTeams.length; j++) {
          allPairs.push({ teamA: cleanTeams[i], teamB: cleanTeams[j] });
        }
      }
    }
    for (let i = allPairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allPairs[i], allPairs[j]] = [allPairs[j], allPairs[i]];
    }
    const ordered = [];
    const remaining = [...allPairs];
    let lastTeams = new Set();
    while (remaining.length > 0) {
      const idx = remaining.findIndex((m) => !lastTeams.has(m.teamA) && !lastTeams.has(m.teamB));
      const chosen = remaining.splice(idx !== -1 ? idx : 0, 1)[0];
      ordered.push({ ...chosen, matchNo: ordered.length + 1 });
      lastTeams = new Set([chosen.teamA, chosen.teamB]);
    }
    saveTournament(tournamentName || 'Default Tournament', cleanTeams, ordered);
    router.push('/setup');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Navbar />
      <main className="max-w-2xl mx-auto px-3 sm:px-6 py-6">
        {!isEditing && existingTourney ? (
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-6 h-6 text-amber-500" />
                <div>
                  <h1 className="text-xl font-bold text-slate-800">{existingTourney.name}</h1>
                  <p className="text-xs text-slate-500">
                    {existingTourney.teams?.length || 0} Teams • {existingTourney.schedule?.length || 0} Scheduled Matches
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Tournament
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {existingTourney.teams?.map((t, i) => (
                <span key={i} className="bg-slate-100 text-slate-800 text-xs font-semibold px-3 py-1 rounded-full">
                  {t}
                </span>
              ))}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => router.push('/setup')}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl text-sm"
              >
                Go to Match Setup
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleScheduleMatches} className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            <div>
              <h1 className="text-xl font-bold text-slate-800">Tournament Setup</h1>
              <p className="text-xs text-slate-500">Set tournament name, teams, and schedule matches</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold uppercase text-slate-500 block mb-1">Tournament Name</label>
              <input
                type="text"
                value={tournamentName}
                onChange={(e) => setTournamentName(e.target.value)}
                placeholder="Gully Premier League"
                className="w-full border border-amber-300 bg-amber-50/40 rounded-md px-3 py-2 text-sm font-medium"
                required
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold uppercase text-slate-600">How many teams?</label>
                <input
                  type="number"
                  min={2}
                  max={16}
                  value={numTeams}
                  onChange={(e) => handleNumTeamsChange(e.target.value)}
                  className="w-20 border border-slate-300 rounded-md px-2.5 py-1 text-sm font-semibold"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold uppercase text-slate-600">Matches with each team?</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={matchesPerPair}
                  onChange={(e) => setMatchesPerPair(e.target.value)}
                  className="w-20 border border-slate-300 rounded-md px-2.5 py-1 text-sm font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {tourneyTeams.map((tName, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={tName}
                  onChange={(e) =>
                    setTourneyTeams((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))
                  }
                  placeholder={`Team ${idx + 1} Name`}
                  className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs"
                  required
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 rounded-xl shadow-sm transition text-sm"
          >
            Schedule Match &amp; Go to Match Setup
          </button>
        </form>
        )}
      </main>
    </div>
  );
}
