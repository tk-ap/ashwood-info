import { getSql, json, normalizeEmail, sendAgentMail, validEmail } from './_dispatch.mjs';
import { sameOrigin } from './_workspace.mjs';

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const raw = String(req.body || '');
  const type = String(req.headers?.['content-type'] || '');
  if (type.includes('application/json')) return raw ? JSON.parse(raw) : {};
  if (type.includes('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(raw));
  return {};
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Method not allowed.' });
  if (!sameOrigin(req)) return json(res, 403, { ok: false, error: 'Request origin not allowed.' });

  try {
    const body = parseBody(req);
    if (String(body.website || '').trim()) return json(res, 200, { ok: true });

    const name = String(body.name || '').trim().slice(0, 160);
    const email = normalizeEmail(body.email);
    const consent = body.consent === true || body.consent === 'true' || body.consent === 'on';
    if (!name) return json(res, 400, { ok: false, error: 'Please enter your name.' });
    if (!validEmail(email) || email.length > 320) return json(res, 400, { ok: false, error: 'Please enter a valid email address.' });
    if (!consent) return json(res, 400, { ok: false, error: 'Please confirm that you want to receive collector-list emails.' });

    const sql = getSql();
    await sql`CREATE TABLE IF NOT EXISTS neither_side_collector_interest (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'subscribed',
      consented_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;

    const rows = await sql`
      INSERT INTO neither_side_collector_interest (email, name, status, consented_at, updated_at)
      VALUES (${email}, ${name}, 'subscribed', NOW(), NOW())
      ON CONFLICT (email) DO UPDATE SET
        name = EXCLUDED.name,
        status = 'subscribed',
        consented_at = NOW(),
        updated_at = NOW()
      RETURNING email, name, (xmax = 0) AS is_new
    `;

    const alreadySubscribed = !rows[0]?.is_new;
    if (!alreadySubscribed) {
      try {
        await sendAgentMail({
          to: email,
          subject: 'Neither Side — collector list confirmed',
          text: [
            `Hello ${rows[0]?.name || name},`,
            '',
            'You’re on the private Neither Side collector list.',
            '',
            'When an original or edition is made available, you’ll receive an email with the first-refusal details and the response window before the work is offered publicly.',
            '',
            'Joining the list does not reserve a work or guarantee availability. There is no obligation to purchase.',
            '',
            'TK Ashwood',
            'ASHWOOD',
          ].join('\\n'),
        });
      } catch (emailError) {
        console.error('Neither Side collector confirmation email failed', emailError);
      }
    }

    return json(res, 201, { ok: true, alreadySubscribed });
  } catch (error) {
    console.error('Neither Side collector signup failed', error);
    return json(res, 500, { ok: false, error: 'Your request could not be saved. Please try again.' });
  }
}
