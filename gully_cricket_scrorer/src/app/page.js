'use client';

import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession, signIn } from 'next-auth/react';
import { io } from 'socket.io-client';
import {
  Copy,
  Check,
  Radio,
  Users,
  RotateCcw,
  ArrowLeftRight,
  Flag,
  Trophy,
  PlusCircle,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Startmatch from '@/components/Startmatch';
import Fireworks from '@/components/Fireworks';
import PlayerProfileModal from '@/components/PlayerProfileModal';
import {
  createMatch,
  createInnings,
  applyBall,
  formatOvers,
  calcSR,
  calcEcon,
  calcRR,
  computeManOfTheMatch,
} from '@/lib/cricketEngine';
import {
  getActiveMatch,
  saveActiveMatch,
  saveMatchToHistory,
  updatePlayerStatsFromMatch,
  getNextTournamentMatch,
  getTournaments,
  clearMatchHistory,
  getMatchHistory,
} from '@/lib/cricketStore';
import { speakCommentary } from '@/lib/tts';

function HomeContent() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const chooseParam = searchParams.get('choose');
  const isChoose = Boolean(chooseParam);

  const [hydrated, setHydrated] = useState(false);
  const [match, setMatch] = useState(null);
  const [homeMode, setHomeMode] = useState(null); // null | 'normal' | 'tournament'
  const [resumePrompt, setResumePrompt] = useState(null); // null | 'normal' | 'tournament'
  const [forceNewSetup, setForceNewSetup] = useState(false);
  const [nextTourneyMatch, setNextTourneyMatch] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [extraRuns, setExtraRuns] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const mediaRecorderRef = useRef(null);
  const micStreamRef = useRef(null);

  // Modals
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wicketType, setWicketType] = useState('Caught');
  const [isWicketNoBall, setIsWicketNoBall] = useState(false);
  const [fielder, setFielder] = useState('');
  const [nextBatsman, setNextBatsman] = useState('');

  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [nextBowler, setNextBowler] = useState('');

  const [inn2Opener1, setInn2Opener1] = useState('');
  const [inn2Opener2, setInn2Opener2] = useState('');
  const [inn2Bowler, setInn2Bowler] = useState('');

  // Room & WebSocket State
  const [activeRoomCode, setActiveRoomCode] = useState('');
  const [showRoomBanner, setShowRoomBanner] = useState(true);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const socketRef = useRef(null);
  const syncTimeoutRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('golive=1') && session && !activeRoomCode) {
      handleCreateRoom();
    }
  }, [session]);

  useEffect(() => {
    if (isChoose) {
      localStorage.removeItem('cric_mgmt_mode_v1');
      setHomeMode(null);
      setMatch(null);
      setHydrated(true);
      return;
    }
    const saved = getActiveMatch();
    if (saved) {
      setMatch(saved);
      if (saved.matchMode) setHomeMode(saved.matchMode);
      const savedRoom =
        saved.roomCode ||
        (saved.matchMode === 'tournament' ? localStorage.getItem('cric_mgmt_tourney_room_v1') : '');
      if (savedRoom) {
        setActiveRoomCode(savedRoom);
        if (!socketRef.current) {
          const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, { path: '/api/socket' });
          socketRef.current = socket;
          socket.on('connect', () => {
            socket.emit('join-room', { roomCode: savedRoom, isHost: true });
          });
          socket.on('viewer-count', (count) => setViewerCount(count));
        }
      }
      try {
        const rawUndo = localStorage.getItem('cric_mgmt_undo_v1');
        if (rawUndo) setUndoStack(JSON.parse(rawUndo));
      } catch {}
    } else if (typeof window !== 'undefined') {
      const savedMode = localStorage.getItem('cric_mgmt_mode_v1');
      if (savedMode === 'normal' || savedMode === 'tournament') {
        setHomeMode(savedMode);
      } else if (getTournaments().length > 0) {
        localStorage.setItem('cric_mgmt_mode_v1', 'tournament');
        setHomeMode('tournament');
      }
    }
    setHydrated(true);
  }, [chooseParam]);

  useEffect(() => {
    if (match) saveActiveMatch(match);
  }, [match]);

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  // Build legacy-compatible state for live room viewers
  const buildRoomState = useCallback((m) => {
    if (!m) return {};
    const inn = m.innings[m.currentInningsIndex];
    const bat1Obj = inn.battingCard.find((b) => b.name === inn.striker) || { runs: 0, balls: 0, fours: 0, sixes: 0 };
    const bat2Obj = inn.battingCard.find((b) => b.name === inn.nonStriker) || { runs: 0, balls: 0, fours: 0, sixes: 0 };
    const bowlObj = inn.bowlingCard.find((b) => b.name === inn.currentBowler) || { runs: 0, wickets: 0, balls: 0 };
    return {
      matchStarted: true,
      totalruns: inn.runs,
      wickets: inn.wickets,
      balls: inn.balls,
      overballs: inn.balls % 6,
      over: Math.floor(inn.balls / 6),
      netrunrate: Number(calcRR(inn.runs, inn.balls)),
      inning: m.currentInningsIndex === 0 ? '1st INNING' : '2nd INNING',
      batteam: inn.battingTeam,
      bowlteam: inn.bowlingTeam,
      finover: m.overs,
      bat1: inn.striker,
      bat2: inn.nonStriker,
      bowl: inn.currentBowler,
      playertf: true,
      player1runs: bat1Obj.runs,
      player1balls: bat1Obj.balls,
      player1fours: bat1Obj.fours,
      player1sixs: bat1Obj.sixes,
      player1sr: Number(calcSR(bat1Obj.runs, bat1Obj.balls)),
      player2runs: bat2Obj.runs,
      player2balls: bat2Obj.balls,
      player2fours: bat2Obj.fours,
      player2sixs: bat2Obj.sixes,
      player2sr: Number(calcSR(bat2Obj.runs, bat2Obj.balls)),
      bowlerruns: bowlObj.runs,
      bowlerwickets: bowlObj.wickets,
      bowlerballs: bowlObj.balls,
      divs: inn.currentOverBalls.map((b) => b.label),
      commentary: inn.commentary,
      status: m.status,
      target: m.target,
      result: m.result,
      fullInnings: m.innings,
      matchMode: m.matchMode || 'normal',
      matchId: m.id,
      playoffStage: m.playoffStage || '',
      tournamentName: m.tournamentName || '',
      tournamentSchedule:
        m.matchMode === 'tournament'
          ? getTournaments().find((t) => t.name === m.tournamentName)?.schedule || []
          : [],
      tournamentTeams:
        m.matchMode === 'tournament'
          ? getTournaments().find((t) => t.name === m.tournamentName)?.teams || []
          : [],
      tournamentHistory:
        m.matchMode === 'tournament'
          ? getMatchHistory().filter((h) => h.matchMode === 'tournament' && h.tournamentName === m.tournamentName)
          : [],
      allMatchHistory: getMatchHistory().slice(0, 20),
    };
  }, []);

  useEffect(() => {
    if (!activeRoomCode || !match) return;
    if (socketRef.current) {
      socketRef.current.emit('score-update', {
        roomCode: activeRoomCode,
        matchState: buildRoomState(match),
      });
    }
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    const delay = match.status === 'completed' || match.status === 'innings_break' ? 0 : 800;
    syncTimeoutRef.current = setTimeout(() => {
      fetch(`/api/rooms/${activeRoomCode}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchState: buildRoomState(match) }),
      }).catch(() => {});
    }, delay);
  }, [activeRoomCode, match, buildRoomState]);

  const handleCreateRoom = async () => {
    if (!match) return;
    if (!session) {
      window.location.href = '/login';
      return;
    }
    const existingCode =
      activeRoomCode ||
      match.roomCode ||
      (match.matchMode === 'tournament' ? localStorage.getItem('cric_mgmt_tourney_room_v1') : '');
    if (existingCode) {
      setActiveRoomCode(existingCode);
      if (!socketRef.current) {
        const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, { path: '/api/socket' });
        socketRef.current = socket;
        socket.on('connect', () => {
          socket.emit('join-room', { roomCode: existingCode, isHost: true });
        });
        socket.on('viewer-count', (count) => setViewerCount(count));
      }
      return;
    }
    setCreatingRoom(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchState: match ? buildRoomState(match) : {} }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to create live room');
        return;
      }
      const code = data.code || data.room?.roomCode;
      if (code) {
        setActiveRoomCode(code);
        setShowRoomBanner(true);
        if (match?.matchMode === 'tournament') {
          localStorage.setItem('cric_mgmt_tourney_room_v1', code);
        }
        setMatch((prev) => (prev ? { ...prev, roomCode: code } : prev));
        const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, { path: '/api/socket' });
        socketRef.current = socket;
        socket.on('connect', () => {
          socket.emit('join-room', { roomCode: code, isHost: true });
        });
        socket.on('viewer-count', (count) => setViewerCount(count));
      }
    } catch (e) {
      console.error('Failed to create room', e);
      alert('Failed to create live room. Check console for details.');
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(`${window.location.origin}/room/${activeRoomCode}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartMatch = (config) => {
    const newMatch = createMatch(config);
    setMatch(newMatch);
    setNextTourneyMatch(null);
    setUndoStack([]);
  };

  const speakText = useCallback((text) => {
    if (!audioEnabled) return;
    speakCommentary(text);
  }, [audioEnabled]);

  const toggleLiveMic = async () => {
    if (micActive) {
      mediaRecorderRef.current?.stop();
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      setMicActive(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const startSegment = () => {
        if (!micStreamRef.current) return;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0 && socketRef.current && activeRoomCode) {
            const reader = new FileReader();
            reader.onloadend = () => {
              socketRef.current.emit('voice-chunk', {
                roomCode: activeRoomCode,
                audio: reader.result,
              });
            };
            reader.readAsDataURL(e.data);
          }
        };
        recorder.onstop = () => {
          if (micStreamRef.current) {
            startSegment();
          }
        };
        recorder.start();
        setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, 1500);
      };

      startSegment();
      setMicActive(true);
    } catch {
      console.error('Microphone permission denied or not available.');
    }
  };

  const handleEvent = (event) => {
    if (!match || match.status !== 'live') return;
    const nextUndo = [...undoStack.slice(-5), match];
    setUndoStack(nextUndo);
    try {
      localStorage.setItem('cric_mgmt_undo_v1', JSON.stringify(nextUndo));
    } catch {}
    const updated = applyBall(match, event);
    setMatch(updated);
    const latestComm = updated.innings[updated.currentInningsIndex]?.commentary?.[0]?.text;
    if (latestComm) speakText(latestComm);

    if (updated.status === 'completed') {
      saveMatchToHistory(updated);
      persistMatchToDatabase(updated);
      updatePlayerStatsFromMatch(updated);
    } else if (updated.status === 'live' && updated._lastOverCompleted) {
      setNextBowler('');
      setShowBowlerModal(true);
    }
  };

  const handleUndo = () => {
    let stack = undoStack;
    if (stack.length === 0 && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('cric_mgmt_undo_v1');
        if (raw) stack = JSON.parse(raw);
      } catch {}
    }
    if (stack.length > 0) {
      const prev = stack[stack.length - 1];
      const nextUndo = stack.slice(0, -1);
      setUndoStack(nextUndo);
      try {
        localStorage.setItem('cric_mgmt_undo_v1', JSON.stringify(nextUndo));
      } catch {}
      setMatch(prev);
      return;
    }

    // Fallback: undo last ball in currentOverBalls if snapshot stack is empty
    if (!match) return;
    const copy = JSON.parse(JSON.stringify(match));
    const inn = copy.innings[copy.currentInningsIndex];
    if (!inn || inn.currentOverBalls.length === 0) return;
    const last = inn.currentOverBalls.pop();
    const runs = Number(last.runs || 0);
    const bowler = inn.bowlingCard.find((b) => b.name === inn.currentBowler);
    const striker = inn.battingCard.find((b) => b.name === inn.striker);

    if (last.type === 'WIDE') {
      const total = 1 + runs;
      inn.runs = Math.max(0, inn.runs - total);
      inn.extras.wide = Math.max(0, inn.extras.wide - total);
      inn.extras.total = Math.max(0, inn.extras.total - total);
      inn.partnership.runs = Math.max(0, inn.partnership.runs - total);
      if (bowler) {
        bowler.runs = Math.max(0, bowler.runs - total);
        bowler.wides = Math.max(0, bowler.wides - 1);
      }
    } else if (last.type === 'NOBALL') {
      const total = 1 + runs;
      inn.runs = Math.max(0, inn.runs - total);
      inn.extras.noball = Math.max(0, inn.extras.noball - 1);
      inn.extras.total = Math.max(0, inn.extras.total - 1);
      inn.partnership.runs = Math.max(0, inn.partnership.runs - total);
      inn.isFreeHit = false;
      if (bowler) {
        bowler.runs = Math.max(0, bowler.runs - total);
        bowler.noballs = Math.max(0, bowler.noballs - 1);
      }
    } else if (last.type === 'BYE' || last.type === 'LEGBYE') {
      inn.runs = Math.max(0, inn.runs - runs);
      inn.balls = Math.max(0, inn.balls - 1);
      if (last.type === 'LEGBYE') inn.extras.legbye = Math.max(0, inn.extras.legbye - runs);
      else inn.extras.bye = Math.max(0, inn.extras.bye - runs);
      inn.extras.total = Math.max(0, inn.extras.total - runs);
      inn.partnership.runs = Math.max(0, inn.partnership.runs - runs);
      inn.partnership.balls = Math.max(0, inn.partnership.balls - 1);
      if (bowler) bowler.balls = Math.max(0, bowler.balls - 1);
      if (striker) striker.balls = Math.max(0, striker.balls - 1);
    } else if (last.type === 'RUN') {
      inn.runs = Math.max(0, inn.runs - runs);
      inn.balls = Math.max(0, inn.balls - 1);
      inn.partnership.runs = Math.max(0, inn.partnership.runs - runs);
      inn.partnership.balls = Math.max(0, inn.partnership.balls - 1);
      if (bowler) {
        bowler.balls = Math.max(0, bowler.balls - 1);
        bowler.runs = Math.max(0, bowler.runs - runs);
      }
      if (striker) {
        striker.runs = Math.max(0, striker.runs - runs);
        striker.balls = Math.max(0, striker.balls - 1);
        if (runs === 4) striker.fours = Math.max(0, striker.fours - 1);
        if (runs === 6) striker.sixes = Math.max(0, striker.sixes - 1);
      }
    }
    if (inn.commentary.length > 0) inn.commentary.shift();
    setMatch(copy);
  };

  const handleSwapStrike = () => {
    if (!match || match.status !== 'live') return;
    const copy = JSON.parse(JSON.stringify(match));
    const inn = copy.innings[copy.currentInningsIndex];
    [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    setMatch(copy);
  };

  const persistMatchToDatabase = (m) => {
    if (!m) return;
    fetch('/api/matches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentName: m.tournamentName || '',
        teamAName: m.teamA?.name || 'Team A',
        teamBName: m.teamB?.name || 'Team B',
        matchMode: m.matchMode || 'normal',
        playoffStage: m.playoffStage || '',
        format: m.format || 'T20',
        overs: m.overs || 20,
        venue: m.venue || 'Local Cricket Ground',
        status: m.status || 'completed',
        result: m.result || '',
        manOfTheMatch: m.manOfTheMatch || '',
        innings: m.innings || [],
      }),
    }).catch(() => {});
  };

  const handleConfirmWicket = (e) => {
    e.preventDefault();
    const curInn = match.innings[match.currentInningsIndex];
    const prevInn = match.currentInningsIndex === 1 ? match.innings[0] : null;
    if (
      nextBatsman &&
      (curInn.battingCard.some((b) => b.name === nextBatsman) ||
        curInn.bowlingCard.some((bw) => bw.name === nextBatsman) ||
        (prevInn && prevInn.battingCard.some((b) => b.name === nextBatsman)))
    ) {
      alert('This player is already playing in this match (or for the other team). Please enter a unique player name.');
      return;
    }
    const nextUndo = [...undoStack.slice(-5), match];
    setUndoStack(nextUndo);
    try {
      localStorage.setItem('cric_mgmt_undo_v1', JSON.stringify(nextUndo));
    } catch {}
    const updated = applyBall(match, {
      type: 'WICKET',
      wicketType,
      fielder,
      isNoBall: isWicketNoBall,
    });

    // Replace striker with nextBatsman if match still live
    if (updated.status === 'live') {
      const inn = updated.innings[updated.currentInningsIndex];
      const incoming = nextBatsman.trim() || 'Waiting for Batsman...';
      inn.striker = incoming;
      if (nextBatsman.trim() && !inn.battingCard.find((b) => b.name === inn.striker)) {
        inn.battingCard.push({
          name: inn.striker,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          status: 'not out',
          dismissal: '',
        });
      }
    }

    setMatch(updated);
    setShowWicketModal(false);
    setIsWicketNoBall(false);
    setFielder('');
    setNextBatsman('');

    if (updated.status === 'completed') {
      saveMatchToHistory(updated);
      persistMatchToDatabase(updated);
      updatePlayerStatsFromMatch(updated);
    } else if (updated.status === 'live' && updated._lastOverCompleted) {
      setNextBowler('');
      setShowBowlerModal(true);
    }
  };

  const handleConfirmBowler = (e) => {
    e.preventDefault();
    const bowlerName = nextBowler.trim();
    if (!bowlerName) return;
    const curInn = match.innings[match.currentInningsIndex];
    const prevInn = match.currentInningsIndex === 1 ? match.innings[0] : null;
    if (
      curInn.battingCard.some((b) => b.name === bowlerName) ||
      (prevInn && prevInn.bowlingCard.some((bw) => bw.name === bowlerName))
    ) {
      alert('A player cannot play for both teams in the same match.');
      return;
    }
    const copy = JSON.parse(JSON.stringify(match));
    const inn = copy.innings[copy.currentInningsIndex];
    inn.currentBowler = nextBowler.trim();
    if (!inn.bowlingCard.find((b) => b.name === inn.currentBowler)) {
      inn.bowlingCard.push({
        name: inn.currentBowler,
        balls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        wides: 0,
        noballs: 0,
        dots: 0,
        currentOverRuns: 0,
      });
    }
    setMatch(copy);
    setShowBowlerModal(false);
  };

  const handleEndInnings = () => {
    if (!match || match.status !== 'live') return;
    const copy = JSON.parse(JSON.stringify(match));
    const inn = copy.innings[copy.currentInningsIndex];
    if (copy.currentInningsIndex === 0) {
      copy.status = 'innings_break';
      copy.target = inn.runs + 1;
    } else {
      copy.status = 'completed';
      if (inn.runs >= copy.target) {
        copy.result = `${inn.battingTeam} won by ${copy.maxWickets - inn.wickets} wickets`;
      } else if (inn.runs === copy.target - 1) {
        copy.result = 'Match Tied!';
      } else {
        copy.result = `${inn.bowlingTeam} won by ${copy.target - 1 - inn.runs} runs`;
      }
      copy.manOfTheMatch = computeManOfTheMatch(copy);
      saveMatchToHistory(copy);
      persistMatchToDatabase(copy);
      updatePlayerStatsFromMatch(copy);
    }
    setMatch(copy);
  };

  const handleEndMatch = () => {
    if (!match || match.status === 'completed') return;
    const copy = JSON.parse(JSON.stringify(match));
    const inn = copy.innings[copy.currentInningsIndex];
    copy.status = 'completed';
    if (copy.currentInningsIndex === 0) {
      copy.result = 'Match Ended (No Result)';
    } else if (inn.runs >= copy.target) {
      copy.result = `${inn.battingTeam} won by ${copy.maxWickets - inn.wickets} wickets`;
    } else if (inn.runs === copy.target - 1) {
      copy.result = 'Match Tied!';
    } else {
      copy.result = `${inn.bowlingTeam} won by ${copy.target - 1 - inn.runs} runs`;
    }
    copy.manOfTheMatch = computeManOfTheMatch(copy);
    saveMatchToHistory(copy);
    updatePlayerStatsFromMatch(copy);
    setMatch(copy);
  };

  const handleStartSecondInnings = (e) => {
    e.preventDefault();
    if (
      inn2Opener1 === inn2Opener2 ||
      inn2Opener1 === inn2Bowler ||
      inn2Opener2 === inn2Bowler
    ) {
      alert('Striker, Non-Striker, and Opening Bowler must have unique names.');
      return;
    }
    const firstInnCheck = match.innings[0];
    if (
      firstInnCheck?.battingCard.some((b) => b.name === inn2Opener1 || b.name === inn2Opener2) ||
      firstInnCheck?.bowlingCard.some((bw) => bw.name === inn2Bowler)
    ) {
      alert('A player cannot play for both teams in the same match.');
      return;
    }
    const copy = JSON.parse(JSON.stringify(match));
    const firstInn = copy.innings[0];
    const secondBat = firstInn.bowlingTeam;
    const secondBowl = firstInn.battingTeam;
    copy.innings.push(
      createInnings(
        secondBat,
        secondBowl,
        inn2Opener1.trim() || 'Batsman 1',
        inn2Opener2.trim() || 'Batsman 2',
        inn2Bowler.trim() || 'Bowler 1'
      )
    );
    copy.currentInningsIndex = 1;
    copy.status = 'live';
    setMatch(copy);
  };

  const handleNewMatch = () => {
    saveActiveMatch(null);
    localStorage.removeItem('cric_mgmt_undo_v1');
    setActiveRoomCode('');
    setMatch(null);
    setUndoStack([]);
    router.push('/setup');
  };

  const handleRematch = () => {
    if (!match) return;
    // Mark previous match between these two teams as rematched so "Completed" badge clears while keeping career stats
    const hist = getMatchHistory();
    const tA = match.teamA?.name?.trim().toLowerCase();
    const tB = match.teamB?.name?.trim().toLowerCase();
    const updatedHist = hist.map((h) =>
      (h.teamA?.name?.trim().toLowerCase() === tA && h.teamB?.name?.trim().toLowerCase() === tB) ||
      (h.teamA?.name?.trim().toLowerCase() === tB && h.teamB?.name?.trim().toLowerCase() === tA)
        ? { ...h, rematched: true }
        : h
    );
    localStorage.setItem('cric_mgmt_matches_v1', JSON.stringify(updatedHist));

    saveActiveMatch(null);
    setMatch(null);
    setUndoStack([]);
    router.push('/setup');
  };

  const handleStartNextTournamentMatch = () => {
    if (!match?.tournamentName) return;
    getNextTournamentMatch(match.tournamentName);
    saveActiveMatch(null);
    setMatch(null);
    setUndoStack([]);
    router.push('/setup');
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <Navbar onCreateRoom={handleCreateRoom} activeRoomCode={activeRoomCode} creatingRoom={creatingRoom} hideNavLinks={!homeMode} />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <Navbar onCreateRoom={handleCreateRoom} activeRoomCode={activeRoomCode} creatingRoom={creatingRoom} hideNavLinks={!homeMode} />
        <main className="w-full px-4 sm:px-8 py-6 space-y-4">
          {activeRoomCode && showRoomBanner && (
            <div className="bg-gradient-to-r from-emerald-900 via-green-800 to-emerald-900 text-white p-4 rounded-2xl shadow-md border border-emerald-700/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                    <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                    LIVE
                  </span>
                  <span className="text-xs text-emerald-100 font-medium">Room Active</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-white/10 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-300" />
                    {viewerCount} watching
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowRoomBanner(false)}
                    title="Close"
                    className="bg-white/10 hover:bg-white/20 text-white/80 hover:text-white w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-black/25 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">Room Code</div>
                    <div className="font-mono text-lg font-extrabold tracking-widest">{activeRoomCode}</div>
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(activeRoomCode)}
                    className="bg-white/15 hover:bg-white/25 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition"
                  >
                    Copy Code
                  </button>
                </div>
                <div className="bg-black/25 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">Shareable Link</div>
                    <div className="text-xs text-emerald-100 truncate">
                      {typeof window !== 'undefined' ? `${window.location.origin}/room/${activeRoomCode}` : `/room/${activeRoomCode}`}
                    </div>
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 shrink-0 transition"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
              </div>
            </div>
          )}
          {!homeMode ? (
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="text-center space-y-1 py-2">
                <h1 className="text-2xl font-extrabold text-slate-800">Choose Match Type</h1>
                <p className="text-sm text-slate-500">Start a quick Normal Match or organize a full Tournament</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={() => setResumePrompt('normal')}
                  className="group bg-white hover:bg-gradient-to-br hover:from-green-50 hover:to-white border-2 border-green-500 rounded-2xl p-6 text-left shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 space-y-2.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-green-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">🏏</div>
                  <div className="text-lg font-extrabold text-green-700">Normal Match</div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Quick 1-on-1 match with custom teams, players, live coin toss, and full scorecard.
                  </p>
                </button>
                <button
                  onClick={() => setResumePrompt('tournament')}
                  className="group bg-white hover:bg-gradient-to-br hover:from-amber-50 hover:to-white border-2 border-amber-500 rounded-2xl p-6 text-left shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 space-y-2.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">🏆</div>
                  <div className="text-lg font-extrabold text-amber-700">Tournament</div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Multi-team tournament with auto-scheduler, Points Table, Orange &amp; Purple Cap.
                  </p>
                </button>
              </div>
              {resumePrompt && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4 text-center">
                    <h3 className="text-lg font-bold text-slate-900">
                      {resumePrompt === 'tournament' ? 'Tournament Already Running' : 'Match Already Running'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {resumePrompt === 'tournament'
                        ? 'Do you want to continue the ongoing tournament or start a new one?'
                        : 'Do you want to continue the ongoing match or start a new one?'}
                    </p>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => {
                          localStorage.setItem('cric_mgmt_mode_v1', resumePrompt);
                          const active = getActiveMatch();
                          if (active && ((resumePrompt === 'tournament' && active.matchMode === 'tournament') || (resumePrompt === 'normal' && active.matchMode !== 'tournament'))) {
                            setMatch(active);
                            setForceNewSetup(false);
                            setHomeMode(resumePrompt);
                            setResumePrompt(null);
                          } else if (resumePrompt === 'tournament') {
                            setHomeMode('tournament');
                            setResumePrompt(null);
                          } else {
                            setResumePrompt(null);
                            router.push('/setup');
                          }
                        }}
                        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl text-sm"
                      >
                        Continue Existing
                      </button>
                      <button
                        onClick={() => {
                          localStorage.setItem('cric_mgmt_mode_v1', resumePrompt);
                          saveActiveMatch(null);
                          if (resumePrompt === 'tournament') {
                            const normalOnly = getMatchHistory().filter((m) => m.matchMode !== 'tournament');
                            localStorage.setItem('cric_mgmt_matches_v1', JSON.stringify(normalOnly));
                            localStorage.removeItem('cric_mgmt_tournaments_v1');
                            localStorage.removeItem('cric_mgmt_tourney_room_v1');
                          }
                          setMatch(null);
                          setUndoStack([]);
                          setNextTourneyMatch(null);
                          setForceNewSetup(true);
                          setResumePrompt(null);
                          if (resumePrompt === 'tournament') {
                            router.push('/tournament-setup');
                          } else {
                            router.push('/setup');
                          }
                        }}
                        className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 rounded-xl text-sm"
                      >
                        Start New
                      </button>
                      <button
                        onClick={() => setResumePrompt(null)}
                        className="w-full text-xs text-slate-500 hover:text-slate-800 py-1"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center space-y-4">
              <div className="text-3xl">🏏</div>
              <h2 className="text-xl font-bold text-slate-800">No Active Match</h2>
              <p className="text-sm text-slate-500">
                Start a match in <strong>Match Setup</strong> to record and view the live score.
              </p>
              <Link
                href="/setup"
                className="inline-block bg-green-600 hover:bg-green-700 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm transition"
              >
                Go to Match Setup
              </Link>
            </div>
          )}
        </main>
      </div>
    );
  }

  const inn = match.innings[match.currentInningsIndex];
  const bat1 = inn.battingCard.find((b) => b.name === inn.striker) || { runs: 0, balls: 0, fours: 0, sixes: 0 };
  const bat2 = inn.battingCard.find((b) => b.name === inn.nonStriker) || { runs: 0, balls: 0, fours: 0, sixes: 0 };
  const bowler = inn.bowlingCard.find((b) => b.name === inn.currentBowler) || { runs: 0, wickets: 0, balls: 0, maidens: 0 };

  const batTeamObj = match.teamA?.name === inn.battingTeam ? match.teamA : match.teamB;
  const bowlTeamObj = match.teamA?.name === inn.bowlingTeam ? match.teamA : match.teamB;

  const ballsRemaining = Math.max(0, match.overs * 6 - inn.balls);
  const runsNeeded = match.target ? Math.max(0, match.target - inn.runs) : null;
  const rrr = match.target && ballsRemaining > 0 ? ((runsNeeded / ballsRemaining) * 6).toFixed(2) : '0.00';

  const currentOverNum = Math.floor(inn.balls / 6) + 1;
  const isPowerplay = match.format === 'T20' && currentOverNum <= 6;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-12">
      <Navbar onCreateRoom={handleCreateRoom} activeRoomCode={activeRoomCode} creatingRoom={creatingRoom} />

      <main className="w-full px-4 sm:px-8 py-4 space-y-4">
        {/* Live Room Banner */}
        {activeRoomCode && showRoomBanner && (
          <div className="bg-gradient-to-r from-emerald-900 via-green-800 to-emerald-900 text-white p-4 rounded-2xl shadow-md border border-emerald-700/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                  LIVE
                </span>
                <span className="text-xs text-emerald-100 font-medium">Room Active</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-white/10 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-300" />
                  {viewerCount} watching
                </span>
                <button
                  type="button"
                  onClick={() => setShowRoomBanner(false)}
                  title="Close"
                  className="bg-white/10 hover:bg-white/20 text-white/80 hover:text-white w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="bg-black/25 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">Room Code</div>
                  <div className="font-mono text-lg font-extrabold tracking-widest">{activeRoomCode}</div>
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(activeRoomCode)}
                  className="bg-white/15 hover:bg-white/25 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition"
                >
                  Copy Code
                </button>
              </div>
              <div className="bg-black/25 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">Shareable Link</div>
                  <div className="text-xs text-emerald-100 truncate">
                    {typeof window !== 'undefined' ? `${window.location.origin}/room/${activeRoomCode}` : `/room/${activeRoomCode}`}
                  </div>
                </div>
                <button
                  onClick={handleCopyCode}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 shrink-0 transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy Link'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Scoreboard Header */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-4 sm:p-5 shadow-md space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <span className="bg-green-600 text-white font-bold px-2 py-0.5 rounded">
                {match.currentInningsIndex === 0 ? '1ST INNINGS' : '2ND INNINGS'}
              </span>
              <span>{match.format} ({match.overs} ov) • {match.venue}</span>
              {isPowerplay && (
                <span className="bg-amber-500 text-slate-950 font-bold px-2 py-0.5 rounded">P1 POWERPLAY</span>
              )}
              {inn.isFreeHit && (
                <span className="bg-red-500 text-white font-bold px-2 py-0.5 rounded animate-pulse">FREE HIT</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Link href="/scorecard" className="underline hover:text-white">Full Scorecard</Link>
              <button onClick={handleNewMatch} className="bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded flex items-center gap-1">
                <PlusCircle className="w-3.5 h-3.5" /> New Match
              </button>
            </div>
          </div>

          <div className="text-center space-y-0.5">
            {match.playoffStage && (
              <div className="text-xs font-extrabold uppercase tracking-widest text-amber-400">
                {match.playoffStage}
              </div>
            )}
            <div className="font-extrabold text-lg sm:text-xl text-emerald-300 tracking-wide">
              {inn.battingTeam} <span className="text-slate-400 font-normal">vs</span> {inn.bowlingTeam}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-slate-300">{inn.battingTeam}</div>
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                {inn.runs}/{inn.wickets}
                <span className="text-lg sm:text-xl font-normal text-slate-300 ml-2">
                  ({formatOvers(inn.balls)} / {match.overs} ov)
                </span>
              </div>
            </div>

            <div className="text-right text-xs sm:text-sm space-y-1">
              <div>CRR: <strong className="text-green-400">{calcRR(inn.runs, inn.balls)}</strong></div>
              {match.target && (
                <>
                  <div>Target: <strong className="text-amber-400">{match.target}</strong> | RRR: <strong className="text-amber-400">{rrr}</strong></div>
                  <div className="text-slate-300">Need <strong>{runsNeeded}</strong> runs in <strong>{ballsRemaining}</strong> balls</div>
                </>
              )}
              <div className="text-slate-400">
                Partnership: {inn.partnership.runs} ({inn.partnership.balls}) • Extras: {inn.extras.total}
              </div>
            </div>
          </div>
        </div>

        {/* Batters & Bowler */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-3.5">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-400 uppercase border-b">
                <tr>
                  <th className="text-left pb-1.5">Batter</th>
                  <th className="text-right pb-1.5">R</th>
                  <th className="text-right pb-1.5">B</th>
                  <th className="text-right pb-1.5">4s</th>
                  <th className="text-right pb-1.5">6s</th>
                  <th className="text-right pb-1.5">SR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="font-semibold">
                  <td className="py-2 text-green-700">
                    <Link href={`/player/${encodeURIComponent(inn.striker)}`} className="hover:underline">
                      {inn.striker} *
                    </Link>
                  </td>
                  <td className="py-2 text-right">{bat1.runs}</td>
                  <td className="py-2 text-right">{bat1.balls}</td>
                  <td className="py-2 text-right">{bat1.fours}</td>
                  <td className="py-2 text-right">{bat1.sixes}</td>
                  <td className="py-2 text-right font-mono text-xs">{calcSR(bat1.runs, bat1.balls)}</td>
                </tr>
                <tr>
                  <td className="py-2">
                    <Link href={`/player/${encodeURIComponent(inn.nonStriker)}`} className="hover:underline">
                      {inn.nonStriker}
                    </Link>
                  </td>
                  <td className="py-2 text-right">{bat2.runs}</td>
                  <td className="py-2 text-right">{bat2.balls}</td>
                  <td className="py-2 text-right">{bat2.fours}</td>
                  <td className="py-2 text-right">{bat2.sixes}</td>
                  <td className="py-2 text-right font-mono text-xs">{calcSR(bat2.runs, bat2.balls)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3.5 flex flex-col justify-between">
            <div className="text-xs text-slate-400 uppercase font-bold">Bowler</div>
            <Link
              href={`/player/${encodeURIComponent(inn.currentBowler)}`}
              className="font-bold text-base mt-1 text-left hover:underline text-slate-900"
            >
              {inn.currentBowler}
            </Link>
            <div className="text-sm text-slate-600 mt-1">
              {formatOvers(bowler.balls)}-{bowler.maidens}-{bowler.runs}-{bowler.wickets}
              <span className="ml-2 text-xs text-slate-400">Econ: {calcEcon(bowler.runs, bowler.balls)}</span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-1.5 flex-wrap min-h-[36px]">
              <span className="text-xs text-slate-400 mr-1">This Over:</span>
              {inn.currentOverBalls.map((b, i) => (
                <span
                  key={i}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    b.type === 'WICKET'
                      ? 'bg-red-600 text-white'
                      : b.runs === 4 || b.runs === 6
                      ? 'bg-green-600 text-white'
                      : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {b.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Scoring Controls */}
        {match.status === 'live' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
            <div className="grid grid-cols-6 gap-2">
              {[0, 1, 2, 3, 4, 6].map((r) => (
                <button
                  key={r}
                  onClick={() => handleEvent({ type: 'RUN', runs: r })}
                  className={`py-3 rounded-xl font-bold text-lg transition shadow-sm ${
                    r === 4 || r === 6
                      ? 'bg-green-600 hover:bg-green-700 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
              <div className="col-span-2 sm:col-span-1 flex items-center justify-between gap-1 bg-slate-100 px-2.5 py-2 rounded-lg text-xs">
                <span className="text-slate-500 font-medium">Extra +</span>
                <div className="flex gap-1">
                  {[0, 1, 2, 3, 4].map((er) => (
                    <button
                      key={er}
                      onClick={() => setExtraRuns(er)}
                      className={`w-6 h-6 rounded font-bold ${
                        extraRuns === er ? 'bg-slate-800 text-white' : 'bg-white text-slate-700'
                      }`}
                    >
                      {er}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => handleEvent({ type: 'WIDE', runs: extraRuns })} className="px-3 py-2.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold text-xs text-center">
                Wide
              </button>
              <button onClick={() => handleEvent({ type: 'NOBALL', runs: extraRuns })} className="px-3 py-2.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold text-xs text-center">
                No Ball
              </button>
              <button onClick={() => handleEvent({ type: 'BYE', runs: Math.max(1, extraRuns) })} className="px-3 py-2.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 font-semibold text-xs text-center">
                Bye
              </button>
              <button onClick={() => handleEvent({ type: 'LEGBYE', runs: Math.max(1, extraRuns) })} className="px-3 py-2.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-900 font-semibold text-xs text-center">
                Leg Bye
              </button>
              <button
                onClick={() => {
                  setIsWicketNoBall(false);
                  if (inn.isFreeHit) setWicketType('Run Out');
                  setShowWicketModal(true);
                }}
                className="px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs text-center"
              >
                WICKET
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
              <button onClick={handleSwapStrike} className="px-3 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-semibold flex items-center justify-center gap-1">
                <ArrowLeftRight className="w-3.5 h-3.5" /> Swap Strike
              </button>
              <button
                onClick={handleUndo}
                className="px-3 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-semibold flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Undo
              </button>
              <button onClick={handleEndInnings} className="px-3 py-2 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1">
                <Flag className="w-3.5 h-3.5" /> End Innings
              </button>
              <button onClick={handleEndMatch} className="px-3 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center justify-center gap-1">
                <Flag className="w-3.5 h-3.5" /> End Match
              </button>
            </div>
          </div>
        )}

        {/* Innings Break */}
        {match.status === 'innings_break' && (
          <form onSubmit={handleStartSecondInnings} className="bg-white rounded-xl shadow-md border-2 border-green-500 p-5 space-y-4">
            <h2 className="text-lg font-bold">Innings Break — Target: {match.target}</h2>
            <p className="text-sm text-slate-600">
              {match.innings[0].bowlingTeam} need {match.target} runs in {match.overs} overs to win.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Striker"
                value={inn2Opener1}
                onChange={(e) => setInn2Opener1(e.target.value)}
                className="border border-slate-300 rounded-md px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="Non-Striker"
                value={inn2Opener2}
                onChange={(e) => setInn2Opener2(e.target.value)}
                className="border border-slate-300 rounded-md px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="Opening Bowler"
                value={inn2Bowler}
                onChange={(e) => setInn2Bowler(e.target.value)}
                className="border border-slate-300 rounded-md px-3 py-2 text-sm"
                required
              />
            </div>
            <button type="submit" className="bg-green-600 hover:bg-green-700 text-white font-bold px-5 py-2.5 rounded-lg text-sm">
              Start 2nd Innings
            </button>
          </form>
        )}

        {/* Match Completed */}
        {match.status === 'completed' && (
          <div className={`bg-white rounded-xl shadow-md border-2 p-6 text-center space-y-3 ${
            match.playoffStage?.toUpperCase() === 'FINAL'
              ? 'border-amber-500 bg-gradient-to-b from-amber-50 via-white to-amber-50'
              : 'border-amber-400'
          }`}>
            {match.playoffStage?.toUpperCase() === 'FINAL' ? (
              <div className="space-y-2">
                <Fireworks />
                <div className="text-4xl animate-bounce">🏆🎉🥳</div>
                <div className="inline-block bg-amber-500 text-white text-xs font-extrabold uppercase tracking-widest px-3 py-1 rounded-full">
                  Tournament Champions
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-amber-700">
                  {match.result?.split(' won ')[0]} won the tournament!
                </h2>
                <p className="text-sm font-semibold text-green-700">{match.result}</p>
              </div>
            ) : match.playoffStage ? (
              <div className="space-y-1.5">
                <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
                <h2 className="text-2xl font-extrabold text-amber-700">
                  {match.result?.split(' won ')[0]} won the {match.playoffStage}!
                </h2>
                <p className="text-sm font-semibold text-green-700">{match.result}</p>
              </div>
            ) : (
              <>
                <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
                <h2 className="text-2xl font-extrabold text-green-700">{match.result}</h2>
              </>
            )}
            {match.manOfTheMatch && (
              <p className="text-sm font-semibold text-slate-600">Man of the Match: {match.manOfTheMatch}</p>
            )}
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/scorecard" className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                View Full Scorecard
              </Link>
              {match.matchMode === 'tournament' && (() => {
                const tourney = getTournaments().find((t) => t.name === match.tournamentName);
                const hist = getMatchHistory();
                const hasMoreLeague = tourney?.schedule?.some(
                  (m) =>
                    !hist.some(
                      (h) =>
                        !h.rematched &&
                        ((h.teamA?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase() &&
                          h.teamB?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase()) ||
                          (h.teamA?.name?.trim().toLowerCase() === m.teamB.trim().toLowerCase() &&
                            h.teamB?.name?.trim().toLowerCase() === m.teamA.trim().toLowerCase()))
                    )
                );
                return (
                  <>
                    <Link href="/matches" className="bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                      Points Table
                    </Link>
                    {hasMoreLeague ? (
                      <button
                        onClick={handleStartNextTournamentMatch}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                      >
                        Start Next Match
                      </button>
                    ) : (
                      <Link
                        href="/scheduled"
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                      >
                        Next →
                      </Link>
                    )}
                  </>
                );
              })()}
              {match.matchMode !== 'tournament' && (
                <button onClick={handleRematch} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                  Rematch
                </button>
              )}
              {match.matchMode !== 'tournament' && (
                <button onClick={handleNewMatch} className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-sm font-semibold">
                  New Match
                </button>
              )}
            </div>
          </div>
        )}

        {/* Commentary */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase text-slate-500">AI Ball-by-Ball Commentary</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLiveMic}
                className={`text-xs font-bold px-3 py-1 rounded-full border transition ${
                  micActive
                    ? 'bg-red-600 text-white border-red-600 animate-pulse'
                    : 'bg-slate-100 text-slate-700 border-slate-300'
                }`}
              >
                {micActive ? '🎙️ Manual Commentary ON' : '🎙️ Manual Commentary'}
              </button>
              <button
                type="button"
                onClick={() => setAudioEnabled((v) => !v)}
                className={`text-xs font-bold px-3 py-1 rounded-full border transition ${
                  audioEnabled
                    ? 'bg-green-600 text-white border-green-600'
                    : 'bg-slate-100 text-slate-700 border-slate-300'
                }`}
              >
                {audioEnabled ? '🔊 AI Commentary ON' : '🔇 AI Commentary OFF'}
              </button>
            </div>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto text-sm">
            {inn.commentary.length === 0 ? (
              <p className="text-slate-400 text-xs">Match started. Waiting for first ball...</p>
            ) : (
              inn.commentary.map((c) => (
                <div key={c.id} className="flex items-start gap-2 py-1 border-b border-slate-100 last:border-0">
                  <span className="font-mono text-xs font-bold bg-slate-100 px-1.5 py-0.5 rounded">{c.label}</span>
                  <span className="text-slate-700">{c.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {/* Wicket Modal */}
      {showWicketModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleConfirmWicket} className="bg-white rounded-xl p-5 w-full max-w-sm space-y-3 shadow-xl">
            <h3 className="font-bold text-lg text-red-600">Wicket — {inn.striker}</h3>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-amber-50 border border-amber-200 px-2.5 py-2 rounded-md cursor-pointer">
              <input
                type="checkbox"
                checked={isWicketNoBall}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setIsWicketNoBall(checked);
                  if (checked && ['Caught', 'Bowled', 'LBW', 'Stumped', 'Hit Wicket'].includes(wicketType)) {
                    setWicketType('Run Out');
                  }
                }}
              />
              On No Ball?
            </label>
            {(inn.isFreeHit || isWicketNoBall) && (
              <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-md">
                Free Hit / No Ball: Only Run Out (or Retired Hurt) is allowed!
              </div>
            )}
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Dismissal Type</label>
              <select value={wicketType} onChange={(e) => setWicketType(e.target.value)} className="w-full border rounded-md px-3 py-2 text-sm mt-1">
                <option value="Caught" disabled={inn.isFreeHit || isWicketNoBall}>Caught</option>
                <option value="Bowled" disabled={inn.isFreeHit || isWicketNoBall}>Bowled</option>
                <option value="LBW" disabled={inn.isFreeHit || isWicketNoBall}>LBW</option>
                <option value="Run Out">Run Out</option>
                <option value="Stumped" disabled={inn.isFreeHit || isWicketNoBall}>Stumped</option>
                <option value="Hit Wicket" disabled={inn.isFreeHit || isWicketNoBall}>Hit Wicket</option>
                <option value="Retired Hurt">Retired Hurt</option>
              </select>
            </div>
            {(wicketType === 'Caught' || wicketType === 'Run Out' || wicketType === 'Stumped') && (
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Fielder</label>
                <input
                  type="text"
                  list="fielders-list"
                  value={fielder}
                  onChange={(e) => setFielder(e.target.value)}
                  placeholder="Fielder name"
                  className="w-full border rounded-md px-3 py-2 text-sm mt-1"
                />
                <datalist id="fielders-list">
                  {bowlTeamObj?.players?.map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>
              </div>
            )}
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Next Batsman *</label>
              <input
                type="text"
                required
                list="next-bat-list"
                value={nextBatsman}
                onChange={(e) => setNextBatsman(e.target.value)}
                placeholder="New batsman name"
                className="w-full border rounded-md px-3 py-2 text-sm mt-1"
              />
              <datalist id="next-bat-list">
                {batTeamObj?.players?.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowWicketModal(false)} className="px-3 py-1.5 text-sm rounded-md border">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 text-sm rounded-md bg-red-600 text-white font-semibold">
                Confirm Out
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Next Bowler Modal */}
      {showBowlerModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleConfirmBowler} className="bg-white rounded-xl p-5 w-full max-w-sm space-y-3 shadow-xl">
            <h3 className="font-bold text-lg">End of Over {Math.floor(inn.balls / 6)}</h3>
            <p className="text-xs text-slate-500">Select the next bowler (Max {match.maxOversPerBowler} overs per bowler).</p>
            <input
              type="text"
              list="next-bowl-list"
              value={nextBowler}
              onChange={(e) => setNextBowler(e.target.value)}
              placeholder="Bowler name"
              className="w-full border rounded-md px-3 py-2 text-sm"
              required
            />
            <datalist id="next-bowl-list">
              {bowlTeamObj?.players?.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
            <div className="flex justify-end gap-2 pt-2">
              <button type="submit" className="px-4 py-1.5 text-sm rounded-md bg-green-600 text-white font-semibold">
                Start Over
              </button>
            </div>
          </form>
        </div>
      )}
      {selectedPlayer && (
        <PlayerProfileModal playerName={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
      <HomeContent />
    </Suspense>
  );
}
