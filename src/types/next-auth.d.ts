import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    accessToken?: string;
    user: {
      id: string;
      email: string;
      name?: string | null;
      role?: 'user' | 'root';
    };
  }

  interface User {
    id: string;
    email: string;
    name?: string;
    accessToken?: string;
    role?: 'user' | 'root';
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    id?: string;
    role?: 'user' | 'root';
  }
}
