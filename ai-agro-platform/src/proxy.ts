import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(_request: NextRequest) {
  void _request;
  // Check if we have an access token in the cookies or if the frontend sends it
  // Since we are storing tokens in localStorage (client-side), we can't reliably check them in standard middleware
  // Next.js middleware runs on the Edge, so it doesn't have access to localStorage.
  
  // Alternative for localStorage auth:
  // We can let the layout/page components handle the redirect, which we already do in the Profile and Dashboard pages.
  // However, to prevent flash of content, we can check for a cookie. Since we don't have cookies setup yet, 
  // we'll just let the client components handle redirects.
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/profile'],
};
