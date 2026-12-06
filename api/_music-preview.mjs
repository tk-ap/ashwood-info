import { neon } from "@neondatabase/serverless";
import { getSql, normalizeEmail, validEmail } from "./_dispatch.mjs";

export function getMusicSql() {
  if (process.env.VERCEL_ENV !== "preview") return getSql();
  const url = process.env.ASHWOOD_MUSIC_PREVIEW_DATABASE_URL?.trim();
  if (!url) throw new Error("Isolated music preview database is not configured");
  return neon(url);
}

export function musicDeliveryFor(email) {
  if (process.env.VERCEL_ENV !== "preview") {
    return process.env.AGENTMAIL_API_KEY?.trim() ? { inbox: "ashwood.info@agentmail.to" } : null;
  }
  const apiKey = process.env.ASHWOOD_MUSIC_PREVIEW_MAIL_KEY?.trim();
  const inbox = normalizeEmail(process.env.ASHWOOD_MUSIC_PREVIEW_INBOX);
  const recipient = normalizeEmail(process.env.ASHWOOD_MUSIC_PREVIEW_RECIPIENT);
  return apiKey && validEmail(inbox) && inbox !== "ashwood.info@agentmail.to"
    && validEmail(recipient) && email === recipient ? { apiKey, inbox } : null;
}
