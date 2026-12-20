import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export async function POST(req) {
  try {
    const { name, email, password } = await req.json();
    if (!name?.trim() || !email?.trim() || !password || password.length < 4) {
      return NextResponse.json(
        { error: 'Name, ID/Email, and Password (min 4 chars) are required.' },
        { status: 400 }
      );
    }

    await connectDB();
    const cleanEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return NextResponse.json({ error: 'Account already exists with this ID/Email.' }, { status: 409 });
    }

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashPassword(password),
    });

    return NextResponse.json({ ok: true, id: user._id.toString() }, { status: 201 });
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Failed to register user.' }, { status: 500 });
  }
}
