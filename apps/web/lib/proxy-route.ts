import { type NextRequest, NextResponse } from 'next/server';

import { canAccessPortal, getAdminApiUrl, type AdminSessionUser } from './admin-api';
import { getServerSession } from './server-fetch';

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

type ProxyHandler = (request: NextRequest, context: RouteContext) => Promise<NextResponse>;

type ProxyRouteOptions = {
  upstreamPrefix: string;
  authorize?: (user: AdminSessionUser, upstreamPath: string) => boolean;
};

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

    const { path } = await context.params;
    if (!Array.isArray(path) || path.length === 0) {
      return jsonError('Not found', 404);
    }

    const segments = parseSegments(path);
    if (segments === null) {
      return jsonError('Invalid path', 400);
    }
    if (segments.length === 0) {
      return jsonError('Not found', 404);
    }

    const upstreamPath = segments
      .join('/')
      .replace(new RegExp(`^api/v1/${upstreamPrefix}/?`, 'i'), '');

    if (authorize && !authorize(session.user, upstreamPath)) {
      return jsonError('Forbidden', 403);
    }

    const headers = new Headers();
    headers.set('Authorization', `Bearer ${session.accessToken}`);
    const contentType = request.headers.get('content-type');
    if (contentType) headers.set('Content-Type', contentType);

    const upstreamUrl = `${getAdminApiUrl()}/api/v1/${upstreamPrefix}/${upstreamPath}${request.nextUrl.search}`;
    const method = request.method.toUpperCase();
    const hasBody = !['GET', 'HEAD'].includes(method);
    const body = hasBody ? await request.text() : undefined;
    const upstreamInit: RequestInit = { method, headers, cache: 'no-store' };
    if (hasBody && body) upstreamInit.body = body;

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
