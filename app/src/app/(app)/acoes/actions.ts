"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/db";

export async function snoozeAction(actionKey: string, until: Date) {
  const session = await requireSession();
  const companyId = session.user.companyId;

  await db.auraActionPreference.upsert({
    where: { companyId_actionKey: { companyId, actionKey } },
    update: { snoozedUntil: until, resolvedAt: null },
    create: { companyId, actionKey, snoozedUntil: until },
  });

  revalidatePath("/acoes");
  revalidatePath("/dashboard");
}

export async function resolveAction(actionKey: string) {
  const session = await requireSession();
  const companyId = session.user.companyId;

  await db.auraActionPreference.upsert({
    where: { companyId_actionKey: { companyId, actionKey } },
    update: { resolvedAt: new Date(), snoozedUntil: null },
    create: { companyId, actionKey, resolvedAt: new Date() },
  });

  revalidatePath("/acoes");
  revalidatePath("/dashboard");
}

export async function unresolveAction(actionKey: string) {
  const session = await requireSession();
  const companyId = session.user.companyId;

  await db.auraActionPreference.updateMany({
    where: { companyId, actionKey },
    data: { resolvedAt: null, snoozedUntil: null },
  });

  revalidatePath("/acoes");
  revalidatePath("/dashboard");
}
