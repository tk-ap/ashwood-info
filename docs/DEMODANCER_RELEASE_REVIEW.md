# demoDanceR release review

This is the music-only candidate in draft PR #317. The showroom and its
navigation change are not included. Production remains on its existing build.

## Preview setup (do not reuse production credentials for tests)

- Use a protected review build, not a public link or a production deployment.
- Give this build a dedicated non-production database and a test AgentMail
  sender credential. Use preview-only settings:
  `ASHWOOD_MUSIC_PREVIEW_DATABASE_URL`, `ASHWOOD_MUSIC_PREVIEW_MAIL_KEY`,
  `ASHWOOD_MUSIC_PREVIEW_INBOX`, and `ASHWOOD_MUSIC_PREVIEW_RECIPIENT`.
  Preview will not inherit the normal music database or mail settings.
  Do not copy live subscriber data. Use an inbox-scoped key for the separate
  sender and allow only the owner's chosen test address. Check that links stay
  on the protected review host (taken from the platform's VERCEL_URL).
- Verify that the preview runtime can read the private music store paths:
  `music/hlf-credits.mp4`, `music/02-havingmyway.mp3`, `music/03-lies.mp3`,
  and `music/04-sorryma.mp3`. Do not make the store public.
- Keep the review link sign-in protected; the opt-out on the music page does
  not remove deployment-level protection.

## Release gates

1. On an actual iPhone, open the ASHWOOD Music menu from a clean session.
   Verify the night-drive entrance, credited HLF play and return to cover,
   and the separate “no thanks, just listen” action.
2. As a guest, play and scrub all three demos and verify sticky-player
   artwork. Starting in a new signed-out session, verify the direct demo
   links do not open. HLF should still play from the entrance.
3. Test one email opt-in, confirmation and unsubscribe. Separately verify
   that no email is sent on a guest visit or when the box is unchecked.
4. Verify the page and JPEG share card on the actual published URL before
   sharing the link, including an in-app browser opened on an iPhone.
5. Confirm the selected production commit and rollback deployment; promote
   only after owner visual approval and end-to-end checks.

Local fixture tests cover no-contact access, range responses, the share
card, and the confirmation/unsubscribe lifecycle without sending real mail.
They do not prove production playback, deliverability, or iOS Safari.
