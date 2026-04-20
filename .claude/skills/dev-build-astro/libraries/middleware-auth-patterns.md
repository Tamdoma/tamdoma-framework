# Middleware Auth Patterns

## Purpose

Implement authentication and authorization using Astro middleware. Validate sessions, protect routes, and manage user context.

## Basic Middleware Setup

**src/middleware.ts:**
```typescript
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  // Runs on every request
  console.log(`Request: ${context.url.pathname}`);
  return next();
});
```

## Session-Based Authentication

### Cookie Session Pattern

```typescript
import { defineMiddleware } from 'astro:middleware';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
}

export const onRequest = defineMiddleware(async (context, next) => {
  // Get session cookie
  const sessionId = context.cookies.get('session')?.value;

  if (sessionId) {
    // Validate session (replace with your auth provider)
    const user = await validateSession(sessionId);

    if (user) {
      // Add user to context.locals
      context.locals.user = user;
      context.locals.isAuthenticated = true;
    }
  }

  return next();
});

async function validateSession(sessionId: string): Promise<User | null> {
  // Replace with actual validation
  // Example: Check database, verify JWT, etc.
  try {
    // Your validation logic here
    return null;
  } catch {
    return null;
  }
}
```

### TypeScript Locals

**src/env.d.ts:**
```typescript
/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    user?: {
      id: string;
      email: string;
      name: string;
      role: 'user' | 'admin';
    };
    isAuthenticated: boolean;
  }
}
```

## Route Protection

### Protect Specific Routes

```typescript
import { defineMiddleware } from 'astro:middleware';

const protectedRoutes = ['/dashboard', '/settings', '/profile'];
const adminRoutes = ['/admin'];

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const sessionId = context.cookies.get('session')?.value;

  // Check protected routes
  const isProtected = protectedRoutes.some((route) =>
    pathname.startsWith(route)
  );
  const isAdmin = adminRoutes.some((route) =>
    pathname.startsWith(route)
  );

  if (isProtected || isAdmin) {
    if (!sessionId) {
      // Redirect to login
      return context.redirect('/login?redirect=' + encodeURIComponent(pathname));
    }

    const user = await validateSession(sessionId);

    if (!user) {
      // Invalid session
      context.cookies.delete('session');
      return context.redirect('/login');
    }

    // Check admin access
    if (isAdmin && user.role !== 'admin') {
      return new Response('Forbidden', { status: 403 });
    }

    context.locals.user = user;
    context.locals.isAuthenticated = true;
  }

  return next();
});
```

## Login/Logout Endpoints

### Login Endpoint

**src/pages/api/auth/login.ts:**
```typescript
import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const email = formData.get('email')?.toString();
  const password = formData.get('password')?.toString();

  if (!email || !password) {
    return new Response(JSON.stringify({ error: 'Missing credentials' }), {
      status: 400,
    });
  }

  // Verify credentials (replace with your auth logic)
  const user = await verifyCredentials(email, password);

  if (!user) {
    return new Response(JSON.stringify({ error: 'Invalid credentials' }), {
      status: 401,
    });
  }

  // Create session
  const sessionId = await createSession(user.id);

  // Set cookie
  cookies.set('session', sessionId, {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 1 week
  });

  return redirect('/dashboard');
};
```

### Logout Endpoint

**src/pages/api/auth/logout.ts:**
```typescript
import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ cookies, redirect }) => {
  const sessionId = cookies.get('session')?.value;

  if (sessionId) {
    // Invalidate session in database
    await invalidateSession(sessionId);
  }

  // Clear cookie
  cookies.delete('session', { path: '/' });

  return redirect('/');
};
```

## Using Auth in Components

### Access User in Pages

```astro
---
const { user, isAuthenticated } = Astro.locals;
---

{isAuthenticated ? (
  <p>Welcome, {user.name}!</p>
  <form method="POST" action="/api/auth/logout">
    <button type="submit">Logout</button>
  </form>
) : (
  <a href="/login">Login</a>
)}
```

### Conditional Rendering

```astro
---
const { user } = Astro.locals;
const isAdmin = user?.role === 'admin';
---

<nav>
  <a href="/">Home</a>
  {user && <a href="/dashboard">Dashboard</a>}
  {isAdmin && <a href="/admin">Admin</a>}
</nav>
```

## CSRF Protection

Astro v5.0+ includes built-in CSRF protection via Origin header validation.

For additional protection:

```typescript
// Middleware CSRF check
export const onRequest = defineMiddleware(async (context, next) => {
  if (context.request.method === 'POST') {
    const origin = context.request.headers.get('origin');
    const host = context.request.headers.get('host');

    if (!origin || !origin.includes(host || '')) {
      return new Response('CSRF validation failed', { status: 403 });
    }
  }

  return next();
});
```

## Cookie Security Options

```typescript
cookies.set('session', sessionId, {
  httpOnly: true,        // Not accessible via JavaScript
  secure: true,          // HTTPS only (set to false in dev)
  sameSite: 'lax',       // Protect against CSRF
  path: '/',             // Available on all routes
  maxAge: 60 * 60 * 24,  // Expires in 1 day
});
```

## Best Practices

1. **Always use httpOnly** - Prevents XSS token theft
2. **Use secure in production** - HTTPS only
3. **Validate on every request** - Don't trust cookies blindly
4. **Set reasonable expiry** - Balance security and UX
5. **Handle redirect after login** - Return users to original page
6. **Invalidate sessions properly** - On logout and password change
