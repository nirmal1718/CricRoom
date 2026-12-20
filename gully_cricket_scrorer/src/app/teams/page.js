'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { getTeams, saveTeams, DEFAULT_TEAMS } from '@/lib/cricketStore';
import { Users, Plus, Trash2, UserPlus, RotateCcw, Shield } from 'lucide-react';

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamShort, setNewTeamShort] = useState('');
  const [newTeamColor, setNewTeamColor] = useState('#16a34a');

  const [playerName, setPlayerName] = useState('');
  const [playerRole, setPlayerRole] = useState('Batsman');
  const [battingStyle, setBattingStyle] = useState('Right-Hand');
  const [bowlingStyle, setBowlingStyle] = useState('None');
  const [jersey, setJersey] = useState('');

  useEffect(() => {
    const loaded = getTeams();
    setTeams(loaded);
    if (loaded.length > 0) setSelectedTeamId(loaded[0].id);
  }, []);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) || teams[0];

  const handleAddTeam = (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    const team = {
      id: `team-${Date.now()}`,
      name: newTeamName.trim(),
      shortName: (newTeamShort.trim() || newTeamName.trim().slice(0, 3)).toUpperCase(),
      color: newTeamColor,
      players: [],
    };
    const updated = [...teams, team];
    setTeams(updated);
    saveTeams(updated);
    setSelectedTeamId(team.id);
    setNewTeamName('');
    setNewTeamShort('');
  };

  const handleDeleteTeam = (id) => {
    const updated = teams.filter((t) => t.id !== id);
    setTeams(updated);
    saveTeams(updated);
    if (selectedTeamId === id) {
      setSelectedTeamId(updated[0]?.id || '');
    }
  };

  const handleAddPlayer = (e) => {
    e.preventDefault();
    if (!playerName.trim() || !selectedTeam) return;
    const newPlayer = {
      id: `p-${Date.now()}`,
      name: playerName.trim(),
      role: playerRole,
      battingStyle,
      bowlingStyle,
      jersey: Number(jersey) || Math.floor(Math.random() * 99) + 1,
      stats: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 },
    };
    const updated = teams.map((t) =>
      t.id === selectedTeam.id ? { ...t, players: [...t.players, newPlayer] } : t
    );
    setTeams(updated);
    saveTeams(updated);
    setPlayerName('');
    setJersey('');
  };

  const handleRemovePlayer = (playerId) => {
    if (!selectedTeam) return;
    const updated = teams.map((t) =>
      t.id === selectedTeam.id
        ? { ...t, players: t.players.filter((p) => p.id !== playerId) }
        : t
    );
    setTeams(updated);
    saveTeams(updated);
  };

  const handleResetDefaults = () => {
    setTeams(DEFAULT_TEAMS);
    saveTeams(DEFAULT_TEAMS);
    setSelectedTeamId(DEFAULT_TEAMS[0].id);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Navbar />
      <main className="max-w-5xl mx-auto px-3 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="w-6 h-6 text-green-600" />
              Teams &amp; Squad Management
            </h1>
            <p className="text-sm text-slate-500">Manage franchises, player roles, styles, and career statistics.</p>
          </div>
          <button
            onClick={handleResetDefaults}
            className="text-xs bg-white border border-slate-300 hover:bg-slate-50 px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default Teams
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left: Team List & Create Team */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 mb-3">Teams ({teams.length})</h2>
              <div className="space-y-2">
                {teams.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTeamId(t.id)}
                    className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer border transition ${
                      selectedTeam?.id === t.id
                        ? 'bg-green-50 border-green-500'
                        : 'bg-slate-50 border-transparent hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                        style={{ backgroundColor: t.color || '#16a34a' }}
                      >
                        {t.shortName}
                      </span>
                      <div>
                        <div className="font-semibold text-sm">{t.name}</div>
                        <div className="text-xs text-slate-500">{t.players.length} players</div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTeam(t.id);
                      }}
                      className="text-slate-400 hover:text-red-500 p-1"
                      title="Delete team"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddTeam} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-green-600" />
                Create New Team
              </h3>
              <input
                type="text"
                placeholder="Team Name (e.g. Royal Challengers)"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                required
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Short (e.g. RCB)"
                  maxLength={4}
                  value={newTeamShort}
                  onChange={(e) => setNewTeamShort(e.target.value.toUpperCase())}
                  className="w-1/2 border border-slate-300 rounded-md px-3 py-1.5 text-sm uppercase"
                />
                <input
                  type="color"
                  value={newTeamColor}
                  onChange={(e) => setNewTeamColor(e.target.value)}
                  className="w-1/2 h-9 border border-slate-300 rounded-md p-1 cursor-pointer"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold text-sm py-2 rounded-md transition"
              >
                Add Team
              </button>
            </form>
          </div>

          {/* Right: Selected Team Squad & Add Player */}
          <div className="md:col-span-2 space-y-4">
            {selectedTeam ? (
              <>
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                        style={{ backgroundColor: selectedTeam.color || '#16a34a' }}
                      >
                        {selectedTeam.shortName}
                      </span>
                      <div>
                        <h2 className="text-lg font-bold">{selectedTeam.name}</h2>
                        <p className="text-xs text-slate-500">{selectedTeam.players.length} Squad Members</p>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                        <tr>
                          <th className="py-2 px-2">#</th>
                          <th className="py-2 px-2">Player</th>
                          <th className="py-2 px-2">Role</th>
                          <th className="py-2 px-2">Style</th>
                          <th className="py-2 px-2 text-right">Mat</th>
                          <th className="py-2 px-2 text-right">Runs</th>
                          <th className="py-2 px-2 text-right">Wkts</th>
                          <th className="py-2 px-2"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedTeam.players.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="py-2 px-2 font-mono text-xs text-slate-500">{p.jersey}</td>
                            <td className="py-2 px-2 font-semibold">{p.name}</td>
                            <td className="py-2 px-2">
                              <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{p.role}</span>
                            </td>
                            <td className="py-2 px-2 text-xs text-slate-500">
                              {p.battingStyle}{p.bowlingStyle !== 'None' ? ` / ${p.bowlingStyle}` : ''}
                            </td>
                            <td className="py-2 px-2 text-right">{p.stats?.matches || 0}</td>
                            <td className="py-2 px-2 text-right font-medium">{p.stats?.runs || 0}</td>
                            <td className="py-2 px-2 text-right font-medium">{p.stats?.wickets || 0}</td>
                            <td className="py-2 px-2 text-right">
                              <button
                                onClick={() => handleRemovePlayer(p.id)}
                                className="text-slate-400 hover:text-red-500"
                                title="Remove player"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {selectedTeam.players.length === 0 && (
                          <tr>
                            <td colSpan={8} className="py-6 text-center text-slate-400 text-sm">
                              No players in this squad yet. Add players below.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <form onSubmit={handleAddPlayer} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
                  <h3 className="font-bold text-sm flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-green-600" />
                    Add Player to {selectedTeam.name}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      placeholder="Player Name"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                      required
                    />
                    <select
                      value={playerRole}
                      onChange={(e) => setPlayerRole(e.target.value)}
                      className="border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                    >
                      <option value="Batsman">Batsman</option>
                      <option value="Bowler">Bowler</option>
                      <option value="All-Rounder">All-Rounder</option>
                      <option value="Wicket-Keeper">Wicket-Keeper</option>
                    </select>
                    <input
                      type="number"
                      placeholder="Jersey #"
                      value={jersey}
                      onChange={(e) => setJersey(e.target.value)}
                      className="border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={battingStyle}
                      onChange={(e) => setBattingStyle(e.target.value)}
                      className="border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                    >
                      <option value="Right-Hand">Right-Hand Bat</option>
                      <option value="Left-Hand">Left-Hand Bat</option>
                    </select>
                    <select
                      value={bowlingStyle}
                      onChange={(e) => setBowlingStyle(e.target.value)}
                      className="border border-slate-300 rounded-md px-3 py-1.5 text-sm"
                    >
                      <option value="None">No Bowling</option>
                      <option value="Right-Arm Fast">Right-Arm Fast</option>
                      <option value="Right-Arm Spin">Right-Arm Spin</option>
                      <option value="Left-Arm Fast">Left-Arm Fast</option>
                      <option value="Left-Arm Spin">Left-Arm Spin</option>
                    </select>
                    <button
                      type="submit"
                      className="bg-green-600 hover:bg-green-700 text-white font-semibold text-sm py-1.5 rounded-md transition"
                    >
                      Add Player
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="bg-white rounded-xl p-8 text-center text-slate-500">
                <Shield className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                Select or create a team to manage its squad.
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
