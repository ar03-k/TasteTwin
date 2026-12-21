import "server-only";

import { getDb } from "./prisma";

import {
  parseAnswers,
  findTasteTwins,
} from "./matching";

export function saveProfile(
  clerkId: string,
  input: unknown
) {
  const preferences = parseAnswers(input);

  if (!preferences) {
    throw new Error("Invalid quiz answers");
  }

  const data = {
    preferences,
    adult: true,
    discoverable: true,
  };

  return getDb().tasteProfile.upsert({
    where: {
      clerkId,
    },

    create: {
      clerkId,
      ...data,
    },

    update: data,

    select: {
      id: true,
    },
  });
}

export function withdraw(clerkId: string) {
  return getDb().tasteProfile.deleteMany({
    where: {
      clerkId,
    },
  });
}

export async function discover(
  clerkId: string,
  approved: string[]
) {
  if (!approved.includes(clerkId)) {
    return null;
  }

  const profiles =
    await getDb().tasteProfile.findMany({
      where: {
        adult: true,
        discoverable: true,
        clerkId: {
          in: approved,
        },
      },

      select: {
        id: true,
        clerkId: true,
        preferences: true,
      },
    });

  const own = parseAnswers(
    profiles.find(
      (profile) => profile.clerkId === clerkId
    )?.preferences
  );

  if (!own) {
    return null;
  }

  const peers = profiles.flatMap((profile) => {
    if (profile.clerkId === clerkId) {
      return [];
    }

    const preferences = parseAnswers(
      profile.preferences
    );

    if (!preferences) {
      return [];
    }

    return [
      {
        alias:
          "Twin #" +
          profile.id.slice(-8).toUpperCase(),

        preferences,
      },
    ];
  });

  return findTasteTwins(own, peers);
}