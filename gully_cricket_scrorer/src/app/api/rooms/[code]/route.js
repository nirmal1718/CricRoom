import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { connectDB } from '@/lib/mongodb';
import Room from '@/models/Room';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const code = params.code?.toUpperCase();
    if (!code) {
      return NextResponse.json({ error: 'Room code is required' }, { status: 400 });
    }

    await connectDB();
    const room = await Room.findOne({ roomCode: code, isActive: true }).lean();
    if (!room) {
      return NextResponse.json({ error: 'Room not found or has ended' }, { status: 404 });
    }

    if (
      room.matchState?.status === 'completed' &&
      room.updatedAt &&
      Date.now() - new Date(room.updatedAt).getTime() > 24 * 60 * 60 * 1000
    ) {
      return NextResponse.json(
        { error: 'This room code has expired (24 hours after match ended).' },
        { status: 410 }
      );
    }

    return NextResponse.json({ room });
  } catch (error) {
    console.error('GET /api/rooms/[code] error:', error);
    return NextResponse.json({ error: 'Failed to load room' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const code = params.code?.toUpperCase();
    const body = await request.json().catch(() => ({}));

    await connectDB();
    const room = await Room.findOne({ roomCode: code, isActive: true });
    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    if (room.hostEmail !== session.user.email) {
      return NextResponse.json({ error: 'Only the room host can update scores' }, { status: 403 });
    }

    room.matchState = body.matchState || {};
    await room.save();

    return NextResponse.json({ ok: true, updatedAt: room.updatedAt });
  } catch (error) {
    console.error('PATCH /api/rooms/[code] error:', error);
    return NextResponse.json({ error: 'Failed to update room' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const code = params.code?.toUpperCase();
    await connectDB();
    const room = await Room.findOne({ roomCode: code });
    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    if (room.hostEmail !== session.user.email) {
      return NextResponse.json({ error: 'Only the room host can close this room' }, { status: 403 });
    }

    room.isActive = false;
    await room.save();

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/rooms/[code] error:', error);
    return NextResponse.json({ error: 'Failed to close room' }, { status: 500 });
  }
}
