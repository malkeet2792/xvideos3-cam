import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isDmcaBlockedId } from './lib/dmcaBlocked';

export function proxy(request: NextRequest) {
  const host = request.headers.get('host') || '';
  if (host.startsWith('www.')) {
    const url = request.nextUrl.clone();
    url.host = host.replace(/^www\./, '');
    url.protocol = 'https:';
    return NextResponse.redirect(url, 301);
  }

  const match = request.nextUrl.pathname.match(/^\/watch\/([^/]+)/);
  if (match && isDmcaBlockedId(match[1])) {
    return new NextResponse('This video has been removed pursuant to a DMCA takedown notice.', {
      status: 410,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
