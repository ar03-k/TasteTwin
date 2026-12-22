import { clerkMiddleware } from "@clerk/nextjs/server";
import {
  NextResponse,
  type NextRequest,
  type NextFetchEvent,
} from "next/server";

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ) {
    return NextResponse.next();
  }
  const origin = process.env.APP_ORIGIN;
  return clerkMiddleware(
    origin ? { authorizedParties: [new URL(origin).origin] } : {},
  )(request, event);
}

export const config = {
  matcher: ["/pilot/:path*", "/api/taste-profile/:path*", "/__clerk/(.*)"],
};
