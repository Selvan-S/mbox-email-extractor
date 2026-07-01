import type { NormalizedEmail } from "@/lib/types";

/**
 * Storage abstraction for parsed emails held between the /upload and /extract
 * requests. The in-memory implementation is the default; a temp-file or Redis
 * implementation can be swapped in for serverless/multi-instance deployments
 * without changing any caller.
 */
export interface SessionStore {
  /** Store emails and return a new session id. */
  create(emails: NormalizedEmail[]): string;
  /** Retrieve emails for a session, or undefined if missing/expired. */
  get(id: string): NormalizedEmail[] | undefined;
  /** Drop a session. */
  delete(id: string): void;
}
