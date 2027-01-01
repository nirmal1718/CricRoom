import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { connectDB } from '@/lib/mongodb';
import Player from '@/models/Player';
import PlayerStatistic from '@/models/PlayerStatistic';

export async function GET(req) {
  try {
    await connectDB();
    const session = await getServerSession(authOptions);
    const ownerEmail = (session?.user?.email || '').toLowerCase();
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code')?.trim().toUpperCase();
    const name = searchParams.get('name')?.trim();

    if (code) {
      const player = await Player.findOne({ playerCode: code, ownerEmail }).lean();
      if (!player) return NextResponse.json({ error: 'Player not found' }, { status: 404 });
      const stats = await PlayerStatistic.find({ playerName: player.fullName, ownerEmail }).lean();
      return NextResponse.json({ player, stats });
    }

    if (name) {
      const stats = await PlayerStatistic.find({ playerName: name, ownerEmail }).lean();
      return NextResponse.json({ stats });
    }

    const players = await Player.find({ ownerEmail }).sort({ createdAt: -1 }).limit(50).lean();
    return NextResponse.json({ players });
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
    const { fullName, battingStyle, bowlingStyle, profileImage, userId } = body;
    if (!fullName) {
      return NextResponse.json({ error: 'fullName is required' }, { status: 400 });
    }
    const existing = await Player.findOne({ fullName: fullName.trim(), ownerEmail });
    if (existing) {
      return NextResponse.json({ player: existing }, { status: 200 });
    }
    const playerCode = `PLY-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const player = await Player.create({
      userId: userId || null,
      ownerEmail,
      playerCode,
      fullName: fullName.trim(),
      battingStyle: battingStyle || 'Right-hand bat',
      bowlingStyle: bowlingStyle || 'Right-arm medium',
      profileImage: profileImage || '',
    });
    return NextResponse.json({ player }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
