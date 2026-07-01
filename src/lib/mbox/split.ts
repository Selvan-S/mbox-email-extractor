/**
 * Split a raw `.mbox` file into individual raw message strings.
 *
 * In the mbox format each message begins with a "From " postmark line (the
 * sender + timestamp written by the mail system, not a real header). We treat
 * a line as a message boundary when it starts with "From " AND is either the
 * first line of the file or preceded by a blank line — the standard heuristic
 * that avoids splitting on an unescaped "From " appearing mid-body.
 *
 * The postmark line itself is dropped from each chunk so the remainder begins
 * with real RFC-822 headers that `mailparser` can consume directly.
 */
export function splitMbox(raw: string): string[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const messages: string[] = [];
  let current: string[] | null = null;
  let prevBlank = true; // start-of-file counts as a boundary

  for (const line of lines) {
    const isBoundary = prevBlank && /^From .+/.test(line);
    if (isBoundary) {
      if (current) messages.push(current.join("\n").trim());
      current = []; // start a fresh message, discarding the postmark line
    } else if (current) {
      current.push(line);
    }
    prevBlank = line.trim() === "";
  }

  if (current) messages.push(current.join("\n").trim());
  return messages.filter((m) => m.length > 0);
}
