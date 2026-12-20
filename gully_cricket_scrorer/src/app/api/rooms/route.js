import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { connectDB } from '@/lib/mongodb';
import Room from '@/models/Room';
import User from '@/models/User';

export const dynamic = 'force-dynamic';

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const rooms = await Room.find({ hostEmail: session.user.email, isActive: true })
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean();

    return NextResponse.json({ rooms });
  } catch (error) {
    console.error('GET /api/rooms error:', error);
    return NextResponse.json({ error: 'Failed to fetch rooms' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Please sign in with Google to create a room' }, { status: 401 });
    }

    await connectDB();
    const cleanEmail = session.user.email.trim().toLowerCase();
    const user = await User.findOneAndUpdate(
      { email: cleanEmail },
      { $setOnInsert: { name: session.user.name || cleanEmail, email: cleanEmail } },
      { upsert: true, new: true }
    );

    const body = await request.json().catch(() => ({}));
    const matchState = body.matchState || {};

    let roomCode = generateRoomCode();
    let exists = await Room.findOne({ roomCode });
    while (exists) {
      roomCode = generateRoomCode();
      exists = await Room.findOne({ roomCode });
    }

    const room = await Room.create({
      roomCode,
      hostId: user._id,
      hostEmail: user.email,
      hostName: user.name,
      isActive: true,
      matchState,
    });

    return NextResponse.json({ room }, { status: 201 });
  } catch (error) {
    console.error('POST /api/rooms error:', error);
    return NextResponse.json({ error: 'Failed to create room' }, { status: 500 });
  }
}
