'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export function Navbar() {
  const { data: session, status } = useSession();
  const isAuthenticated = status === 'authenticated';

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/' });
  };

  const getUserInitials = (name?: string | null) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <nav className="border-b bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo and Brand */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ background: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)' }}
              >
                <svg width="20" height="15" viewBox="0 0 32 24" fill="none">
                  <circle cx="13" cy="8" r="4.2" fill="#ffffff" />
                  <path d="M5.5 21c0-4.6 3.6-7.4 7.5-7.4s7.5 2.8 7.5 7.4" fill="#ffffff" />
                  <path
                    d="M22.5 5.5c1.4 1.3 2.3 3.1 2.3 5s-.9 3.7-2.3 5"
                    stroke="#ffffff"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    fill="none"
                    opacity={0.9}
                  />
                  <path
                    d="M25.6 3c2.3 2.1 3.7 5 3.7 7.5s-1.4 5.4-3.7 7.5"
                    stroke="#ffffff"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    fill="none"
                    opacity={0.6}
                  />
                </svg>
              </div>
              <span className="text-xl font-bold text-gray-900">NFC Profile</span>
            </Link>
          </div>

          {/* Navigation Links and User Menu */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                {/* Navigation Links for Authenticated Users */}
                <div className="hidden md:flex items-center space-x-1">
                  <Link href="/dashboard">
                    <Button variant="ghost" className="text-sm font-medium">
                      Dashboard
                    </Button>
                  </Link>
                  <Link href="/dashboard/profile">
                    <Button variant="ghost" className="text-sm font-medium">
                      Profile
                    </Button>
                  </Link>
                  <Link href="/dashboard/analytics">
                    <Button variant="ghost" className="text-sm font-medium">
                      Analytics
                    </Button>
                  </Link>
                  <Link href="/dashboard/billing">
                    <Button variant="ghost" className="text-sm font-medium">
                      Billing
                    </Button>
                  </Link>
                  <Link href="/dashboard/orders">
                    <Button variant="ghost" className="text-sm font-medium">
                      Order Cards
                    </Button>
                  </Link>
                </div>

                {/* User Dropdown Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="relative h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={undefined} alt={session?.user?.name || 'User'} />
                        <AvatarFallback>{getUserInitials(session?.user?.name)}</AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end" forceMount>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{session?.user?.name || 'User'}</p>
                        <p className="text-xs leading-none text-muted-foreground">{session?.user?.email}</p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/settings" className="cursor-pointer">
                        Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-red-600">
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                {/* Login/Register Buttons for Unauthenticated Users */}
                <Link href="/login">
                  <Button variant="ghost" className="text-sm font-medium">
                    Login
                  </Button>
                </Link>
                <Link href="/register">
                  <Button className="text-sm font-medium">
                    Register
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
