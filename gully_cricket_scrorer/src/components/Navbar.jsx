'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useSession, signIn, signOut } from 'next-auth/react';
import { LogIn, LogOut, Radio, Users, Menu, X } from 'lucide-react';

const Navbar = ({ onCreateRoom, activeRoomCode, creatingRoom, hideNavLinks = false, viewerTabs = null }) => {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const navClass = (path) =>
    `px-2.5 py-1.5 rounded-md transition ${
      pathname === path ? 'bg-green-950 font-bold shadow-sm' : 'hover:bg-green-700'
    }`;
  const [joinCode, setJoinCode] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navMode, setNavMode] = useState('tournament');
  const [hasActiveMatch, setHasActiveMatch] = useState(false);
  const [storedRoomCode, setStoredRoomCode] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const m = localStorage.getItem('cric_mgmt_mode_v1');
      if (m === 'normal' || m === 'tournament') {
        setNavMode(m);
      }
      setHasActiveMatch(Boolean(localStorage.getItem('cric_mgmt_active_match_v1')));
      setStoredRoomCode(
        localStorage.getItem('cric_mgmt_room_v1') ||
          localStorage.getItem('cric_mgmt_tourney_room_v1') ||
          ''
      );
    }
  });

  const effectiveRoomCode = activeRoomCode || storedRoomCode;

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    setJoinCode('');
    setMobileMenuOpen(false);
    router.push(`/room/${cleaned}`);
  };

  return (
    <nav className="bg-green-800 text-white shadow-md sticky top-0 z-40">
      <div className="w-full px-4 sm:px-8">
        <div className="flex items-center justify-between h-14 gap-4">
          {/* Brand */}
          <div className="flex items-center gap-4">
            <Link href="/" className="font-bold text-lg sm:text-xl tracking-tight flex items-center gap-2 whitespace-nowrap">
              <span>🏏</span>
              <span>Gully Cricket</span>
            </Link>
            <div className="hidden xl:flex items-center gap-1.5 text-sm font-medium whitespace-nowrap">
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    localStorage.removeItem('cric_mgmt_mode_v1');
                  }
                  router.push('/?choose=' + Date.now());
                }}
                className="hover:bg-green-600 px-2.5 py-1.5 rounded-md transition"
              >
                Home
              </button>
            {!hideNavLinks && !pathname?.startsWith('/room') && (
                <>
                  {navMode !== 'normal' && (
                    <Link href="/tournament-setup" className={navClass('/tournament-setup')}>
                      Tournament Setup
                    </Link>
                  )}
                  <Link href="/setup" className={navClass('/setup')}>
                    Match Setup
                  </Link>
                  {navMode !== 'normal' && (
                    <Link href="/scheduled" className={navClass('/scheduled')}>
                      Scheduled
                    </Link>
                  )}
                  <Link href="/" className={navClass('/')}>
                    Scorer
                  </Link>
                  <Link href="/scorecard" className={navClass('/scorecard')}>
                    Scorecard
                  </Link>
                  {navMode === 'normal' && (
                    <Link href="/history" className={navClass('/history')}>
                      History
                    </Link>
                  )}
                  {navMode !== 'normal' && (
                    <Link href="/matches" className={navClass('/matches')}>
                      Matches & Table
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Desktop Actions */}
          <div className="hidden xl:flex items-center gap-2.5 shrink-0">
            <form onSubmit={handleJoinSubmit} className="flex items-center bg-white/15 rounded-md overflow-hidden border border-white/25">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Room code..."
                maxLength={8}
                className="bg-transparent text-white placeholder-white/75 text-xs px-2.5 py-1.5 w-28 focus:outline-none uppercase"
              />
              <button
                type="submit"
                className="bg-green-700 hover:bg-green-800 text-xs font-semibold px-2.5 py-1.5 transition flex items-center gap-1"
              >
                <Users className="w-3.5 h-3.5" />
                Join
              </button>
            </form>

            {!hideNavLinks && (
              <button
                onClick={() => {
                  if (!hasActiveMatch && !effectiveRoomCode) return;
                  if (onCreateRoom) {
                    onCreateRoom();
                  } else if (!session) {
                    router.push('/login');
                  } else {
                    window.location.href = '/?golive=1';
                  }
                }}
                disabled={creatingRoom || (!hasActiveMatch && !effectiveRoomCode)}
                title={!hasActiveMatch && !effectiveRoomCode ? 'Start a match first to Go Live' : 'Go Live'}
                className="bg-white text-green-700 hover:bg-green-50 font-semibold text-xs px-3 py-1.5 rounded-md shadow-sm transition flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Radio className="w-3.5 h-3.5 text-red-500" />
                {effectiveRoomCode ? `Live: ${effectiveRoomCode}` : creatingRoom ? 'Creating...' : 'Go Live'}
              </button>
            )}

            {status === 'loading' ? null : session ? (
              <div className="flex items-center gap-2 pl-2 border-l border-white/25">
                {session.user?.image && (
                  <img
                    src={session.user.image}
                    alt={session.user.name || 'User'}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="w-7 h-7 rounded-full border border-white/50 object-cover"
                  />
                )}
                <span className="text-xs font-medium max-w-[100px] truncate">
                  {session.user?.name?.split(' ')[0]}
                </span>
                <button
                  onClick={() => signOut()}
                  className="bg-green-700 hover:bg-green-800 text-xs px-2.5 py-1.5 rounded-md transition flex items-center gap-1"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => router.push('/login')}
                className="bg-green-700 hover:bg-green-800 text-xs font-semibold px-3 py-1.5 rounded-md transition flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                Login
              </button>
            )}
          </div>

          {/* Sidebar Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-1.5 rounded-md hover:bg-green-600 transition"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Slide-out Sidebar */}
      {mobileMenuOpen && (
        <div className="xl:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[80vw] bg-green-700 text-white h-full shadow-2xl p-5 flex flex-col gap-4 overflow-y-auto z-10">
            <div className="flex items-center justify-between border-b border-green-500/40 pb-3">
              <span className="font-bold text-lg flex items-center gap-2">🏏 Gully Cricket</span>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 rounded hover:bg-green-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            {pathname?.startsWith('/room') && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (typeof window !== 'undefined') {
                    localStorage.removeItem('cric_mgmt_mode_v1');
                  }
                  router.push('/?choose=' + Date.now());
                }}
                className="text-center bg-green-800 hover:bg-green-600 py-2 rounded-md text-sm font-medium"
              >
                Home
              </button>
            )}
            {viewerTabs && (
              <div className="flex flex-col gap-1.5 border-b border-green-500/40 pb-3">
                {viewerTabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      t.onClick();
                      setMobileMenuOpen(false);
                    }}
                    className={`text-left px-3 py-2 rounded-md text-sm font-medium ${
                      t.active ? 'bg-amber-500 text-white font-bold' : 'bg-green-800/60 hover:bg-green-600'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}
            {!hideNavLinks && !pathname?.startsWith('/room') && (
              <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (typeof window !== 'undefined') {
                    localStorage.removeItem('cric_mgmt_mode_v1');
                  }
                  router.push('/?choose=' + Date.now());
                }}
                className="text-center bg-green-700/60 hover:bg-green-700 py-2 rounded-md text-sm font-medium"
              >
                Home
              </button>
              {navMode !== 'normal' && (
                <Link
                  href="/tournament-setup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center bg-green-700/60 hover:bg-green-700 py-2 rounded-md text-sm font-medium"
                >
                  Tournament Setup
                </Link>
              )}
              <Link
                href="/setup"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center bg-green-700/60 hover:bg-green-700 py-2 rounded-md text-sm font-medium"
              >
                Match Setup
              </Link>
              {navMode !== 'normal' && (
                <Link
                  href="/scheduled"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center bg-green-700/60 hover:bg-green-700 py-2 rounded-md text-sm font-medium"
                >
                  Scheduled
                </Link>
              )}
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center bg-green-700/60 hover:bg-green-700 py-2 rounded-md text-sm font-medium"
              >
                Scorer
              </Link>
              <Link
                href="/scorecard"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center bg-green-700/60 hover:bg-green-700 py-2 rounded-md text-sm font-medium"
              >
                Scorecard
              </Link>
              {navMode === 'normal' ? (
                <Link
                  href="/history"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center bg-green-700/60 hover:bg-green-700 py-2 rounded-md text-sm font-medium"
                >
                  History
                </Link>
              ) : (
                <Link
                  href="/matches"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center bg-green-700/60 hover:bg-green-700 py-2 rounded-md text-sm font-medium"
                >
                  Matches &amp; Table
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleJoinSubmit} className="flex items-center bg-white/15 rounded-md overflow-hidden border border-white/25">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter Room Code..."
              maxLength={8}
              className="bg-transparent text-white placeholder-white/75 text-sm px-3 py-2 flex-1 focus:outline-none uppercase"
            />
            <button
              type="submit"
              className="bg-green-700 hover:bg-green-800 text-sm font-semibold px-4 py-2 transition flex items-center gap-1"
            >
              <Users className="w-4 h-4" />
              Join
            </button>
          </form>

          {session && (
            <div className="flex items-center gap-2.5 bg-green-800/60 px-3 py-2 rounded-lg text-xs">
              {session.user?.image && (
                <img
                  src={session.user.image}
                  alt={session.user.name || 'User'}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-7 h-7 rounded-full border border-white/50 object-cover"
                />
              )}
              <div className="min-w-0">
                <div className="font-bold truncate">{session.user?.name}</div>
                <div className="text-[11px] text-green-200 truncate">{session.user?.email}</div>
              </div>
            </div>
          )}

          {effectiveRoomCode && typeof window !== 'undefined' && (
            <div className="bg-green-800/70 border border-white/15 rounded-lg p-2.5 space-y-1.5">
              <div className="text-[10px] uppercase tracking-wider text-green-200 font-semibold">Shareable Link</div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-white truncate">
                  {`${window.location.origin}/room/${effectiveRoomCode}`}
                </span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(`${window.location.origin}/room/${effectiveRoomCode}`)}
                  className="shrink-0 bg-white text-green-700 hover:bg-green-50 text-xs font-semibold px-2.5 py-1 rounded transition"
                >
                  Copy
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {!hideNavLinks && onCreateRoom && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onCreateRoom();
                }}
                disabled={creatingRoom}
                className="flex-1 bg-white text-green-700 font-semibold text-sm py-2 px-3 rounded-md flex items-center justify-center gap-1.5"
              >
                <Radio className="w-4 h-4 text-red-500" />
                {effectiveRoomCode ? `Live: ${effectiveRoomCode}` : creatingRoom ? 'Creating...' : 'Go Live'}
              </button>
            )}

            {session ? (
              <button
                onClick={() => signOut()}
                className="bg-green-800 text-white text-sm font-medium py-2 px-3 rounded-md flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            ) : (
              <button
                onClick={() => signIn('google')}
                className="flex-1 bg-green-800 text-white text-sm font-semibold py-2 px-3 rounded-md flex items-center justify-center gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                Google Login
              </button>
            )}
            </div>
          </aside>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
