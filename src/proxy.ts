import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: [
    "/pilot/:path*",
    "/api/taste-profile/:path*",
    "/__clerk/(.*)",
  ],
};