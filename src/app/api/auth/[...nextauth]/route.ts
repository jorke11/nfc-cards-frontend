import NextAuth, { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import axios from "axios";

const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          // Direct axios call to avoid circular dependencies
          const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

          const response = await axios.post(`${API_URL}/auth/login`, {
            email: credentials.email,
            password: credentials.password,
          }, {
            withCredentials: true,
          });

          // Backend returns 'accessToken' not 'token'
          if (response.data?.accessToken && response.data?.user) {
            return {
              id: response.data.user.id,
              email: response.data.user.email,
              name: response.data.user.email,
              accessToken: response.data.accessToken,
              role: response.data.user.role,
            } as any;
          }

          return null;
        } catch (error: any) {
          console.error("Auth error:", error?.response?.data || error.message);
          return null;
        }
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google" && profile) {
        try {
          const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
          const googleProfile = profile as any;
          const [fallbackFirstName, ...fallbackLastNameParts] = (googleProfile.name || '').split(' ');

          const response = await axios.post(`${API_URL}/auth/oauth`, {
            provider: 'google',
            providerId: googleProfile.sub,
            email: googleProfile.email,
            firstName: googleProfile.given_name || fallbackFirstName || 'Google',
            lastName: googleProfile.family_name || fallbackLastNameParts.join(' ') || 'User',
            photoUrl: googleProfile.picture,
          });

          if (response.data?.accessToken && response.data?.user) {
            token.accessToken = response.data.accessToken;
            token.id = response.data.user.id;
            token.role = response.data.user.role;
          } else {
            throw new Error('OAuth exchange did not return an access token');
          }
        } catch (error: any) {
          console.error("Google OAuth exchange error:", error?.response?.data || error.message);
          // Don't return a token without accessToken — that would let NextAuth
          // create a session cookie the backend will reject on every request.
          throw new Error(
            error?.response?.data?.message || 'Google sign-in failed'
          );
        }
        return token;
      }

      if (user) {
        token.accessToken = (user as any).accessToken;
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session as any).accessToken = token.accessToken;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
