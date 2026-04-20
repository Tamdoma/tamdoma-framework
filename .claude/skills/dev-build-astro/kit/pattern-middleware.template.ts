/**
 * Astro Middleware Template
 *
 * Handles authentication, security headers, and request processing.
 *
 * Usage:
 * 1. Copy to src/middleware.ts
 * 2. Configure protected routes
 * 3. Implement session validation
 *
 * Reference: libraries/middleware-auth-patterns.md
 */

import { defineMiddleware } from 'astro:middleware';

// Define protected route patterns
const protectedRoutes = ['/dashboard', '/settings', '/profile'];
const adminRoutes = ['/admin'];

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Check if route requires authentication
  const isProtected = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );
  const isAdmin = adminRoutes.some((route) => pathname.startsWith(route));

  if (isProtected || isAdmin) {
    // Get session from cookie
    const sessionId = context.cookies.get('session')?.value;

    if (!sessionId) {
      // No session - redirect to login
      const redirectUrl = encodeURIComponent(pathname);
      return context.redirect(`/login?redirect=${redirectUrl}`);
    }

    // Validate session (implement your validation logic)
    const user = await validateSession(sessionId);

    if (!user) {
      // Invalid session - clear cookie and redirect
      context.cookies.delete('session', { path: '/' });
      return context.redirect('/login');
    }

    // Check admin access
    if (isAdmin && user.role !== 'admin') {
      return new Response('Forbidden', { status: 403 });
    }

    // Add user to context.locals for use in pages
    context.locals.user = user;
    context.locals.isAuthenticated = true;
  }

  // Continue to the page
  const response = await next();

  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  return response;
});

/**
 * Validate session token
 *
 * TODO: Implement your session validation logic
 * - Check database for valid session
 * - Verify JWT if using tokens
 * - Check session expiry
 */
async function validateSession(
  sessionId: string
): Promise<{ id: string; email: string; name: string; role: string } | null> {
  // Example implementation - replace with your auth logic
  try {
    // Check session in database
    // const session = await db.sessions.findUnique({ where: { id: sessionId } });
    // if (!session || session.expiresAt < new Date()) return null;
    // return session.user;

    // Placeholder - remove in production
    return null;
  } catch {
    return null;
  }
}
