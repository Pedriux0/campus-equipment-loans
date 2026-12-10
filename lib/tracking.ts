// Tracking-code format, shared by the server (to create codes) and the lookup
// form (to tidy up what someone typed). No server code: client-safe.

// No 0/O or 1/I/L, so a code read aloud or copied by hand can't be mistyped.
export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_PATTERN = /^LN-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

/**
 * Turns what a person typed into the canonical form, e.g. " ln 7k3qx9 " -> "LN-7K3QX9".
 * Returns null if it can't be a tracking code.
 */
export function normalizeTrackingCode(raw: string): string | null {
  let s = raw.trim().toUpperCase().replace(/[\s_]+/g, "");
  if (!s.startsWith("LN")) s = `LN-${s}`; // they typed just the 6 characters
  s = s.replace(/^LN-?/, "LN-");
  return CODE_PATTERN.test(s) ? s : null;
}
