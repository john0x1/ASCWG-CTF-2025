import { NextResponse, NextRequest } from 'next/server'

// Function to check if user is authenticated based on cookies/session
function isUserAuthenticated(request: NextRequest): boolean {
  // Check for authentication cookie/token
  const authCookie = request.cookies.get('auth-token')
  const sessionCookie = request.cookies.get('next-auth.session-token')
  const customAuth = request.cookies.get('user-session')
  
  // Check Authorization header for Bearer token
  const authHeader = request.headers.get('authorization')
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  
  // For demo purposes, accept any of these auth methods:
  // 1. auth-token cookie with value "authenticated"
  // 2. next-auth.session-token cookie (any value)
  // 3. user-session cookie with value "logged-in"
  // 4. Authorization Bearer token with value "valid-token"
  
  if (authCookie?.value === 'authenticated') {
    console.log('✅ Auth via auth-token cookie')
    return true
  }
  
  if (sessionCookie?.value) {
    console.log('✅ Auth via next-auth session cookie')
    return true
  }
  
  if (customAuth?.value === 'logged-in') {
    console.log('✅ Auth via user-session cookie')
    return true
  }
  
  if (bearerToken === 'valid-token') {
    console.log('✅ Auth via Bearer token')
    return true
  }
  
  console.log('❌ No valid authentication found')
  return false
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // CVE-2025-29927 protection for /api/users/ endpoints only
  if (pathname.startsWith('/api/users/')) {
    const hasExploitHeader = request.headers.has('x-middleware-subrequest')
    const exploitValue = request.headers.get('x-middleware-subrequest')
    console.log('🔍 Middleware checking:', pathname)
    console.log('x-middleware-subrequest present:', hasExploitHeader)
    console.log('x-middleware-subrequest value:', exploitValue)
    
    // This is the vulnerability - if the header is present, bypass auth
    if (hasExploitHeader) {
      console.log('🔓 VULNERABILITY: Bypassing authentication due to x-middleware-subrequest header!')
      return NextResponse.next()
    }
    
    // Real authentication check
    const isAuthenticated = isUserAuthenticated(request)
    
    if (!isAuthenticated) {
      console.log('🚫 Auth failed - blocking/redirecting')
      if (pathname.startsWith('/api/')) {
        // For API routes, return 401 instead of redirect
        return new NextResponse(
          JSON.stringify({ error: 'Unauthorized', message: 'Authentication required' }), 
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
      } else {
        // For pages, redirect to home page
        return NextResponse.redirect(new URL('/', request.url))
      }
    }
    
    console.log('✅ Authentication successful - allowing access')
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/api/users/:path*']
} 