import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';

export const dynamic = 'force-dynamic';

const NextAuthHandler = NextAuth.default || NextAuth;
const Google = GoogleProvider.default || GoogleProvider;
const Credentials = CredentialsProvider.default || CredentialsProvider;

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(hash, 'hex'));
}

export const authOptions = {
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    Google({
      clientId: process.env.GOOGLE_ID,
      clientSecret: process.env.GOOGLE_SECRET,
    }),
    Credentials({
      name: 'ID & Password',
      credentials: {
        email: { label: 'ID / Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        await connectDB();
        const user = await User.findOne({ email: credentials.email.trim().toLowerCase() }).lean();
        if (!user || !user.password) return null;
        if (!verifyPassword(credentials.password, user.password)) return null;
        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image || '',
        };
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user, account }) {
      try {
        await connectDB();
        await User.findOneAndUpdate(
          { email: user.email },
          {
            name: user.name,
            email: user.email,
            image: user.image || '',
            googleId: account?.providerAccountId || '',
          },
          { upsert: true, new: true }
        );
        return true;
      } catch (error) {
        console.error('Error saving user to MongoDB:', error);
        return false;
      }
    },
    async session({ session }) {
      if (session?.user?.email) {
        try {
          await connectDB();
          const dbUser = await User.findOne({ email: session.user.email }).lean();
          if (dbUser) {
            session.user.id = dbUser._id.toString();
          }
        } catch (error) {
          console.error('Error fetching user in session callback:', error);
        }
      }
      return session;
    },
  },
};

const handler = NextAuthHandler(authOptions);
export { handler as GET, handler as POST };
