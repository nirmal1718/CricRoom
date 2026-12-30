// Pure Cricket Match Engine (T20, ODI, T10, Custom)

export function formatOvers(balls) {
  const o = Math.floor(balls / 6);
  const b = balls % 6;
  return `${o}.${b}`;
}

export function calcSR(runs, balls) {
  if (!balls) return '0.00';
  return ((runs / balls) * 100).toFixed(2);
}

export function calcEcon(runs, balls) {
  if (!balls) return '0.00';
  return ((runs / balls) * 6).toFixed(2);
}

export function calcRR(runs, balls) {
  if (!balls) return '0.00';
  return ((runs / balls) * 6).toFixed(2);
}

export function createInnings(battingTeam, bowlingTeam, opener1, opener2, openingBowler) {
  return {
    battingTeam,
    bowlingTeam,
    runs: 0,
    wickets: 0,
    balls: 0,
    extras: { wide: 0, noball: 0, bye: 0, legbye: 0, penalty: 0, total: 0 },
    striker: opener1,
    nonStriker: opener2,
    currentBowler: openingBowler,
    isFreeHit: false,
    currentOverBalls: [],
    overHistory: [],
    commentary: [],
    fallOfWickets: [],
    partnership: { runs: 0, balls: 0 },
    partnerships: [],
    battingCard: [
      { name: opener1, runs: 0, balls: 0, fours: 0, sixes: 0, status: 'not out', dismissal: '' },
      { name: opener2, runs: 0, balls: 0, fours: 0, sixes: 0, status: 'not out', dismissal: '' },
    ],
    bowlingCard: [
      { name: openingBowler, balls: 0, maidens: 0, runs: 0, wickets: 0, wides: 0, noballs: 0, dots: 0, currentOverRuns: 0 },
    ],
  };
}

export function createMatch({
  matchMode = 'normal',
  tournamentName = '',
  playoffStage = '',
  format = 'T20',
  overs = 20,
  maxOversPerBowler = 4,
  maxWickets = 10,
  venue = 'Local Ground',
  teamA,
  teamB,
  tossWinner,
  tossDecision,
  opener1,
  opener2,
  openingBowler,
}) {
  const batFirst =
    (tossWinner === teamA.name && tossDecision === 'Bat') ||
    (tossWinner === teamB.name && tossDecision === 'Bowl')
      ? teamA
      : teamB;
  const bowlFirst = batFirst.name === teamA.name ? teamB : teamA;

  return {
    id: `match-${Date.now()}`,
    createdAt: new Date().toISOString(),
    matchMode,
    tournamentName: matchMode === 'tournament' ? tournamentName.trim() || 'Default Tournament' : '',
    playoffStage,
    format,
    overs,
    maxOversPerBowler,
    maxWickets,
    venue,
    teamA,
    teamB,
    tossWinner,
    tossDecision,
    currentInningsIndex: 0,
    status: 'live', // 'live' | 'innings_break' | 'completed'
    target: null,
    result: null,
    manOfTheMatch: null,
    innings: [createInnings(batFirst.name, bowlFirst.name, opener1, opener2, openingBowler)],
  };
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function getOrAddBatsman(inn, name) {
  let b = inn.battingCard.find((p) => p.name === name);
  if (!b) {
    b = { name, runs: 0, balls: 0, fours: 0, sixes: 0, status: 'not out', dismissal: '' };
    inn.battingCard.push(b);
  }
  return b;
}

function getOrAddBowler(inn, name) {
  let bw = inn.bowlingCard.find((p) => p.name === name);
  if (!bw) {
    bw = { name, balls: 0, maidens: 0, runs: 0, wickets: 0, wides: 0, noballs: 0, dots: 0, currentOverRuns: 0 };
    inn.bowlingCard.push(bw);
  }
  return bw;
}

export function applyBall(matchState, event) {
  // event: { type: 'RUN' | 'WIDE' | 'NOBALL' | 'BYE' | 'LEGBYE' | 'PENALTY' | 'WICKET', runs: number, wicketType?: string, fielder?: string }
  const match = clone(matchState);
  if (match.status !== 'live') return match;

  const inn = match.innings[match.currentInningsIndex];
  const striker = getOrAddBatsman(inn, inn.striker);
  const bowler = getOrAddBowler(inn, inn.currentBowler);

  const runs = Number(event.runs || 0);
  let isLegalBall = true;
  let ballLabel = '';
  let commText = '';

  const overStr = formatOvers(inn.balls + 1);

  if (event.type === 'RUN') {
    inn.runs += runs;
    inn.balls += 1;
    striker.runs += runs;
    striker.balls += 1;
    if (runs === 4) striker.fours += 1;
    if (runs === 6) striker.sixes += 1;

    bowler.balls += 1;
    bowler.runs += runs;
    bowler.currentOverRuns += runs;
    if (runs === 0) bowler.dots += 1;

    inn.partnership.runs += runs;
    inn.partnership.balls += 1;
    inn.isFreeHit = false;

    ballLabel = runs === 0 ? '•' : String(runs);
    const aiPhrases = {
      0: [
        `Tight line from ${bowler.name}, ${striker.name} defends solidly.`,
        `Dot ball! ${striker.name} leaves it alone outside off.`,
        `Good length delivery, straight to the fielder. No run.`,
      ],
      1: [
        `${striker.name} tucks it into the gap for a quick single.`,
        `Pushed to mid-on, they scamper across for 1 run.`,
      ],
      2: [
        `Nicely placed by ${striker.name}, they come back for two!`,
        `Driven into the deep, good running between the wickets for 2.`,
      ],
      3: [
        `Superb placement! They push hard and complete 3 runs.`,
      ],
      4: [
        `CRACKING SHOT! ${striker.name} pierces the gap for FOUR!`,
        `FOUR! Timed to perfection, races away to the boundary!`,
      ],
      6: [
        `MASSIVE SIX! ${striker.name} launches it over the ropes!`,
        `OUT OF THE PARK! Clean strike from ${striker.name} for SIX!`,
      ],
    };
    const pool = aiPhrases[runs] || [`${runs} runs scored.`];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    commText = `${overStr} ${bowler.name} to ${striker.name}: ${picked}`;

    if (runs % 2 === 1) {
      [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }
  } else if (event.type === 'WIDE') {
    isLegalBall = false;
    const totalWide = 1 + runs;
    inn.runs += totalWide;
    inn.extras.wide += totalWide;
    inn.extras.total += totalWide;
    bowler.runs += totalWide;
    bowler.wides += 1;
    bowler.currentOverRuns += totalWide;
    inn.partnership.runs += totalWide;

    ballLabel = runs > 0 ? `WD+${runs}` : 'WD';
    commText = `${overStr} ${bowler.name} to ${striker.name}: Wide${runs > 0 ? ` + ${runs}` : ''}`;

    if (runs % 2 === 1) {
      [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }
  } else if (event.type === 'NOBALL') {
    isLegalBall = false;
    const totalNB = 1 + runs;
    inn.runs += totalNB;
    inn.extras.noball += 1;
    inn.extras.total += 1;
    striker.runs += runs;
    if (runs === 4) striker.fours += 1;
    if (runs === 6) striker.sixes += 1;

    bowler.runs += totalNB;
    bowler.noballs += 1;
    bowler.currentOverRuns += totalNB;
    inn.partnership.runs += totalNB;
    inn.isFreeHit = true;

    ballLabel = runs > 0 ? `NB+${runs}` : 'NB';
    commText = `${overStr} ${bowler.name} to ${striker.name}: NO BALL!${runs > 0 ? ` + ${runs} runs` : ''} (Free Hit next)`;

    if (runs % 2 === 1) {
      [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }
  } else if (event.type === 'BYE' || event.type === 'LEGBYE') {
    const isLegBye = event.type === 'LEGBYE';
    inn.runs += runs;
    inn.balls += 1;
    if (isLegBye) inn.extras.legbye += runs;
    else inn.extras.bye += runs;
    inn.extras.total += runs;

    striker.balls += 1;
    bowler.balls += 1;
    inn.partnership.runs += runs;
    inn.partnership.balls += 1;
    inn.isFreeHit = false;

    ballLabel = `${isLegBye ? 'LB' : 'B'}${runs}`;
    commText = `${overStr} ${bowler.name} to ${striker.name}: ${runs} ${isLegBye ? 'Leg Bye' : 'Bye'}${runs > 1 ? 's' : ''}`;

    if (runs % 2 === 1) {
      [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    }
  } else if (event.type === 'PENALTY') {
    isLegalBall = false;
    inn.runs += runs;
    inn.extras.penalty += runs;
    inn.extras.total += runs;
    ballLabel = `P+${runs}`;
    commText = `${overStr} Penalty: +${runs} runs awarded to ${inn.battingTeam}`;
  } else if (event.type === 'WICKET') {
    const wType = event.wicketType || 'Bowled';
    const isFreeHitOrNB = Boolean(inn.isFreeHit || event.isNoBall);
    const disallowedOnFreeHit = ['Bowled', 'Caught', 'LBW', 'Stumped', 'Hit Wicket'];
    if (isFreeHitOrNB && disallowedOnFreeHit.includes(wType)) {
      return match;
    }

    const fielder = event.fielder ? ` (${event.fielder})` : '';

    if (wType === 'Retired Hurt') {
      isLegalBall = false;
      striker.status = 'retired hurt';
      striker.dismissal = 'retired hurt';
      ballLabel = 'RH';
      commText = `${overStr} ${striker.name} is Retired Hurt.`;
    } else {
      if (event.isNoBall) {
        isLegalBall = false;
        inn.runs += 1;
        inn.extras.noball += 1;
        inn.extras.total += 1;
        bowler.runs += 1;
        bowler.noballs += 1;
        bowler.currentOverRuns += 1;
      } else {
        inn.balls += 1;
        striker.balls += 1;
        bowler.balls += 1;
      }
      inn.wickets += 1;
      striker.status = 'out';

      let dismissalText = '';
      if (wType === 'Bowled') dismissalText = `b ${bowler.name}`;
      else if (wType === 'Caught') dismissalText = `c${fielder} b ${bowler.name}`;
      else if (wType === 'LBW') dismissalText = `lbw b ${bowler.name}`;
      else if (wType === 'Stumped') dismissalText = `st${fielder} b ${bowler.name}`;
      else if (wType === 'Hit Wicket') dismissalText = `hit wicket b ${bowler.name}`;
      else if (wType === 'Run Out') dismissalText = `run out${fielder}${event.isNoBall ? ' (NB)' : ''}`;

      striker.dismissal = dismissalText;
      if (wType !== 'Run Out') {
        bowler.wickets += 1;
      }

      inn.fallOfWickets.push({
        wicket: inn.wickets,
        runs: inn.runs,
        over: formatOvers(inn.balls),
        batsman: striker.name,
        dismissal: dismissalText,
      });

      inn.partnerships.push({
        runs: inn.partnership.runs,
        balls: inn.partnership.balls + (event.isNoBall ? 0 : 1),
        batsmen: `${inn.striker} & ${inn.nonStriker}`,
      });
      inn.partnership = { runs: 0, balls: 0 };
      inn.isFreeHit = Boolean(event.isNoBall);

      ballLabel = event.isNoBall ? 'NB+W' : 'W';
      commText = `${overStr} OUT! ${striker.name} ${dismissalText} (${striker.runs} off ${striker.balls})`;
    }
  }

  inn.currentOverBalls.push({ label: ballLabel, type: event.type, runs });
  inn.commentary.unshift({ id: `${Date.now()}-${Math.random()}`, over: overStr, text: commText, label: ballLabel });
  if (inn.commentary.length > 60) inn.commentary.pop();

  // Check end of over
  let overCompleted = false;
  if (isLegalBall && inn.balls > 0 && inn.balls % 6 === 0) {
    overCompleted = true;
    if (bowler.currentOverRuns === 0) {
      bowler.maidens += 1;
    }
    bowler.currentOverRuns = 0;
    inn.overHistory.push({
      overNumber: Math.floor(inn.balls / 6),
      bowler: bowler.name,
      balls: [...inn.currentOverBalls],
      runsInOver: inn.currentOverBalls.reduce((s, b) => s + (b.runs || 0) + (b.type === 'WIDE' || b.type === 'NOBALL' ? 1 : 0), 0),
    });
    inn.currentOverBalls = [];
    // Rotate strike at end of over
    [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
  }

  // Check innings / match completion
  const maxBalls = match.overs * 6;
  const isAllOut = inn.wickets >= match.maxWickets;
  const isOversDone = inn.balls >= maxBalls;

  if (match.currentInningsIndex === 0) {
    if (isAllOut || isOversDone) {
      match.status = 'innings_break';
      match.target = inn.runs + 1;
    }
  } else {
    // 2nd innings chase
    if (inn.runs >= match.target) {
      match.status = 'completed';
      const wicketsLeft = match.maxWickets - inn.wickets;
      match.result = `${inn.battingTeam} won by ${wicketsLeft} wicket${wicketsLeft !== 1 ? 's' : ''}`;
      match.manOfTheMatch = computeManOfTheMatch(match);
    } else if (isAllOut || isOversDone) {
      match.status = 'completed';
      if (inn.runs === match.target - 1) {
        match.result = 'Match Tied!';
      } else {
        const runMargin = match.target - 1 - inn.runs;
        match.result = `${inn.bowlingTeam} won by ${runMargin} run${runMargin !== 1 ? 's' : ''}`;
      }
      match.manOfTheMatch = computeManOfTheMatch(match);
    }
  }

  match._lastOverCompleted = overCompleted;
  return match;
}

export function computeManOfTheMatch(match) {
  const scores = {};
  match.innings.forEach((inn) => {
    inn.battingCard.forEach((b) => {
      scores[b.name] = (scores[b.name] || 0) + b.runs + b.fours * 2 + b.sixes * 4;
    });
    inn.bowlingCard.forEach((bw) => {
      scores[bw.name] = (scores[bw.name] || 0) + bw.wickets * 25 + bw.maidens * 10;
    });
  });
  let best = null;
  let bestPts = -1;
  Object.entries(scores).forEach(([name, pts]) => {
    if (pts > bestPts) {
      bestPts = pts;
      best = name;
    }
  });
  return best;
}
