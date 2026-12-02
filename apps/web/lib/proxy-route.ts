import { type NextRequest, NextResponse } from 'next/server';

import { canAccessPortal, getAdminApiUrl, type AdminSessionUser } from './admin-api';
import { getServerSession } from './server-fetch';

type RouteContext = {
  params: Promise<{
    // Optional so `[[...path]]` routes can reach the upstream root (e.g. POST /api/v1/category).
    path?: string[];
  }>;
};

type ProxyHandler = (request: NextRequest, context: RouteContext) => Promise<NextResponse>;

type ProxyRouteOptions = {
  upstreamPrefix: string;
  authorize?: (user: AdminSessionUser, upstreamPath: string, method: string) => boolean;
};

// Uploads are capped at 4 MB in the forms; this stops oversized bodies before they are buffered.
const MAX_BODY_BYTES = 6 * 1024 * 1024;

const jsonError = (message: string, status: number): NextResponse =>
  NextResponse.json(
    { success: false, error: message },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );

const parseSegments = (path: string[]): string[] | null => {
  const segments: string[] = [];
  for (const raw of path) {
    let segment: string;
    try {
      segment = decodeURIComponent(raw);
    } catch {
      return null;
    }
    if (segment.includes('/') || segment.includes('..')) return null;
    const cleaned = segment.trim();
    // A lone '.' is a dot segment the URL parser would collapse, bypassing path allowlists.
    if (cleaned === '.') return null;
    if (cleaned) segments.push(cleaned);
  }
  return segments;
};

const createProxyHandler = ({ upstreamPrefix, authorize }: ProxyRouteOptions): ProxyHandler =>
  async (request, context) => {
    const session = await getServerSession();

    if (!session || !canAccessPortal(session.user)) {
      return jsonError('Unauthorized', 401);
    }

    const { path = [] } = await context.params;
    const segments = parseSegments(path);
    if (segments === null) {
      return jsonError('Invalid path', 400);
    }

    const hasPrefix =
      segments.slice(0, 3).join('/').toLowerCase() === `api/v1/${upstreamPrefix}`.toLowerCase();
    const upstreamSegments = hasPrefix ? segments.slice(3) : segments;
    const upstreamPath = upstreamSegments.join('/');
    const method = request.method.toUpperCase();

    if (authorize && !authorize(session.user, upstreamPath, method)) {
      return jsonError('Forbidden', 403);
    }

    const headers = new Headers();
    headers.set('Authorization', `Bearer ${session.accessToken}`);
    const contentType = request.headers.get('content-type');
    if (contentType) headers.set('Content-Type', contentType);

    // Re-encode so a decoded '?', '#' or backslash cannot change the upstream URL after authorize ran.
    const encodedPath = upstreamSegments.map(encodeURIComponent).join('/');
    const upstreamUrl = `${getAdminApiUrl()}/api/v1/${upstreamPrefix}${encodedPath ? `/${encodedPath}` : ''}${request.nextUrl.search}`;
    const upstreamInit: RequestInit = { method, headers, cache: 'no-store' };
    // The size cap needs a declared length (browsers always send one); refuse a body without it.
    const declaredLength = ['GET', 'HEAD'].includes(method) ? null : request.headers.get('content-length');
    if (declaredLength === null && request.body !== null && !['GET', 'HEAD'].includes(method)) {
      return jsonError('Length required', 411);
    }
    if (declaredLength !== null) {
      const length = Number(declaredLength);
      if (!Number.isSafeInteger(length) || length < 0) {
        return jsonError('Invalid request', 400);
      }
      if (length > MAX_BODY_BYTES) {
        return jsonError('Upload is too large', 413);
      }
      // Raw bytes keep multipart bodies (ad and category images) intact with their boundary.
      if (length > 0) upstreamInit.body = await request.arrayBuffer();
    }

    let upstream: Response;
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), 30_000);

    try {
      upstream = await fetch(upstreamUrl, { ...upstreamInit, signal: timeoutController.signal });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return jsonError('Upstream request timed out', 504);
      }
      return jsonError('Upstream request failed', 502);
    } finally {
      clearTimeout(timeoutId);
    }

    const responseBuffer = await upstream.arrayBuffer();
    const responseHeaders = new Headers({
      'Cache-Control': 'no-store',
      'Content-Type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
    });
    const contentDisposition = upstream.headers.get('content-disposition');
    if (contentDisposition) responseHeaders.set('Content-Disposition', contentDisposition);

    return new NextResponse(responseBuffer.byteLength > 0 ? responseBuffer : null, {
      status: upstream.status,
      headers: responseHeaders,
    });
  };

export const createProxyRoute = (options: ProxyRouteOptions) => {
  const handler = createProxyHandler(options);
  return {
    GET: handler,
    POST: handler,
    PUT: handler,
    PATCH: handler,
    DELETE: handler,
  };
};
