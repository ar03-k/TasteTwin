import { auth } from "@clerk/nextjs/server";

import { parseAnswers } from "@/lib/matching";

import {
  NextResponse,
  connection,
} from "next/server";

import { getDb } from "@/lib/prisma";

export async function GET() {

  await connection();

  try {

    // Check authentication

    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "You are not logged in",
        },
        { status: 401 }
      );
    }

    // Check pilot access

    const approvedUsers = (
      process.env.PILOT_USER_IDS ?? ""
    )
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    if (!approvedUsers.includes(userId)) {
      return NextResponse.json(
        {
          success: false,
          message: "You are not approved for the pilot",
        },
        { status: 403 }
      );
    }

    // Connect to database

    const db = getDb();

    // Search for the user's Food DNA profile

    const profile = await db.tasteProfile.findUnique({
      where: {
        clerkId: userId,
      },

      select: {
        preferences: true,
        discoverable: true,
        createdAt: true,
      },
    });

    // Return result

    return NextResponse.json(
      {
        success: true,
        message: "Database connected successfully",
        hasProfile: Boolean(profile),
        profile,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );

  } catch (error) {

    console.error("Profile lookup error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve profile",
      },
      { status: 500 }
    );

  }

}
export async function POST(request: Request) {

  try {

    // Check authentication

    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "You are not logged in",
        },
        { status: 401 }
      );
    }

    // Check pilot access

    const approvedUsers = (
      process.env.PILOT_USER_IDS ?? ""
    )
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);

    if (!approvedUsers.includes(userId)) {
      return NextResponse.json(
        {
          success: false,
          message: "You are not approved for the pilot",
        },
        { status: 403 }
      );
    }

    // Validate the request

    if (
      request.headers.get("origin") !==
        new URL(request.url).origin ||
      request.headers.get("x-tastetwin") !== "pilot"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request",
        },
        { status: 403 }
      );
    }

    // Receive data from frontend

    const body = await request.json().catch(() => null);

    const preferences = parseAnswers(
      body?.preferences
    );

    // Validate quiz answers

    if (!preferences) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid food preferences",
        },
        { status: 400 }
      );
    }

    // Check consent

    if (
      body.adult !== true ||
      body.consent !== true
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please confirm age and consent",
        },
        { status: 400 }
      );
    }

    // Connect to Neon

    const db = getDb();

    // Create or update profile

    const profile = await db.tasteProfile.upsert({

      where: {
        clerkId: userId,
      },

      create: {
        clerkId: userId,
        preferences,
        adult: true,
        discoverable: false,
      },

      update: {
        preferences,
        adult: true,
      },

      select: {
        id: true,
        preferences: true,
        updatedAt: true,
      },

    });

    return NextResponse.json(
      {
        success: true,
        message: "Food DNA saved successfully",
        profile,
      },
      { status: 200 }
    );

  } catch (error) {

    console.error("Profile saving error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to save Food DNA",
      },
      { status: 500 }
    );

  }

}