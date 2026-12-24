import { NextRequest, NextResponse } from "next/server";
import { isDmcaBlockedId } from "./lib/dmcaBlocked";

export function middleware(req: NextRequest) {
  const match = req.nextUrl.pathname.match(/^\/watch\/([^/]+)/);
  if (match && isDmcaBlockedId(match[1])) {
    return new NextResponse("This video has been removed pursuant to a DMCA takedown notice.", {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/watch/:path*"],
};
