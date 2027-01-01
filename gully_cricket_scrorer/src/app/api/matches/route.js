import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { connectDB } from '@/lib/mongodb';
import Match from '@/models/Match';
import Innings from '@/models/Innings';
import Delivery from '@/models/Delivery';
import PlayerStatistic from '@/models/PlayerStatistic';

export async function GET() {
  try {
    await connectDB();
    const matches = await Match.find({}).sort({ createdAt: -1 }).limit(100).lean();
    return NextResponse.json({ matches });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const session = await getServerSession(authOptions);
    const ownerEmail = (session?.user?.email || '').toLowerCase();
    const body = await req.json();
    const {
      tournamentName = '',
      teamAName,
      teamBName,
      matchMode = 'normal',
      playoffStage = '',
      format = 'T20',
      overs = 20,
      venue = 'Local Cricket Ground',
      status = 'completed',
      result = '',
      manOfTheMatch = '',
      innings = [],
    } = body;

    if (!teamAName || !teamBName) {
      return NextResponse.json({ error: 'teamAName and teamBName are required' }, { status: 400 });
    }

    const matchDoc = await Match.create({
      tournamentName,
      teamAName,
      teamBName,
      matchMode,
      playoffStage,
      format,
      overs,
      venue,
      status,
      result,
      manOfTheMatch,
    });

    const playersInMatch = new Map();

    for (let idx = 0; idx < innings.length; idx++) {
      const inn = innings[idx];
      const innDoc = await Innings.create({
        matchId: matchDoc._id,
        inningsNumber: idx + 1,
        battingTeamName: inn.battingTeam || teamAName,
        bowlingTeamName: inn.bowlingTeam || teamBName,
        totalRuns: inn.runs || 0,
        totalWickets: inn.wickets || 0,
        totalBalls: inn.balls || 0,
        extras: inn.extras || {},
        battingCard: inn.battingCard || [],
        bowlingCard: inn.bowlingCard || [],
      });

      // Persist ball-by-ball deliveries if present
      if (Array.isArray(inn.ballLog) && inn.ballLog.length > 0) {
        const deliveryDocs = inn.ballLog.map((b, bIdx) => ({
          inningsId: innDoc._id,
          overNumber: Math.floor(bIdx / 6) + 1,
          ballNumber: (bIdx % 6) + 1,
          batsmanRuns: b.runs || 0,
          extraRuns: b.extraRuns || 0,
          extraType: b.extraType || '',
          isWicket: Boolean(b.isWicket),
          wicketType: b.wicketType || '',
          batsmanName: b.batsman || '',
          bowlerName: b.bowler || '',
        }));
        await Delivery.insertMany(deliveryDocs);
      }

      for (const b of inn.battingCard || []) {
        if (!b.name) continue;
        const prev = playersInMatch.get(b.name) || { runs: 0, ballsFaced: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 };
        prev.runs += b.runs || 0;
        prev.ballsFaced += b.balls || 0;
        prev.fours += b.fours || 0;
        prev.sixes += b.sixes || 0;
        playersInMatch.set(b.name, prev);
      }

      for (const bw of inn.bowlingCard || []) {
        if (!bw.name) continue;
        const prev = playersInMatch.get(bw.name) || { runs: 0, ballsFaced: 0, fours: 0, sixes: 0, wickets: 0, ballsBowled: 0, runsConceded: 0 };
        prev.wickets += bw.wickets || 0;
        prev.ballsBowled += bw.balls || 0;
        prev.runsConceded += bw.runs || 0;
        playersInMatch.set(bw.name, prev);
      }
    }

    // Update permanent PlayerStatistic collection scoped per user
    for (const [playerName, s] of playersInMatch.entries()) {
      const existing = await PlayerStatistic.findOne({ ownerEmail, playerName, format });
      if (existing) {
        existing.matches += 1;
        existing.runs += s.runs;
        existing.ballsFaced += s.ballsFaced;
        existing.fours += s.fours;
        existing.sixes += s.sixes;
        existing.wickets += s.wickets;
        existing.ballsBowled += s.ballsBowled;
        existing.runsConceded += s.runsConceded;
        existing.average = existing.matches > 0 ? Number((existing.runs / existing.matches).toFixed(2)) : 0;
        await existing.save();
      } else {
        await PlayerStatistic.create({
          ownerEmail,
          playerName,
          format,
          matches: 1,
          runs: s.runs,
          ballsFaced: s.ballsFaced,
          fours: s.fours,
          sixes: s.sixes,
          wickets: s.wickets,
          ballsBowled: s.ballsBowled,
          runsConceded: s.runsConceded,
          average: s.runs,
        });
      }
    }

    return NextResponse.json({ match: matchDoc }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
