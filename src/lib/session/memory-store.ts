import { randomUUID } from "node:crypto";
import type { NormalizedEmail } from "@/lib/types";
import type { SessionStore } from "./store";

const TTL_MS = 30 * 60 * 1000; // 30 minutes

interface Entry {
  emails: NormalizedEmail[];
  createdAt: number;
}

class MemorySessionStore implements SessionStore {
  private readonly entries = new Map<string, Entry>();

  create(emails: NormalizedEmail[]): string {
    this.prune();
    const id = randomUUID();
    this.entries.set(id, { emails, createdAt: Date.now() });
    return id;
  }

  get(id: string): NormalizedEmail[] | undefined {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    if (Date.now() - entry.createdAt > TTL_MS) {
      this.entries.delete(id);
      return undefined;
    }
    return entry.emails;
  }

  delete(id: string): void {
    this.entries.delete(id);
  }

  private prune(): void {
    const now = Date.now();
    for (const [id, entry] of this.entries) {
      if (now - entry.createdAt > TTL_MS) this.entries.delete(id);
    }
  }
}

/**
 * Single shared instance. Stashed on globalThis so it survives Next.js dev
 * hot-reloads (which re-evaluate modules and would otherwise reset the Map).
 */
const globalForStore = globalThis as unknown as { __sessionStore?: SessionStore };

export const sessionStore: SessionStore =
  globalForStore.__sessionStore ?? (globalForStore.__sessionStore = new MemorySessionStore());
