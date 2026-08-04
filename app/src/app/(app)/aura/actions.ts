"use server";

import { requireSession } from "@/lib/session";
import { parseCommand } from "@/lib/aura-nlu";
import { executeCommand } from "@/lib/aura-command-executor";

export async function sendMessage(text: string): Promise<{ reply: string }> {
  const session = await requireSession();
  const command = parseCommand(text);
  return executeCommand(session.user.companyId, command);
}
