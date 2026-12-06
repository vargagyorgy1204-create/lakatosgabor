## Testing speed (default = FAST)
- After a change: one screenshot at 1440x900 and one at 390x844 of the changed section, plus a console-error check. That's it.
- NO Lighthouse, NO frame sequences/videos, NO extra viewports unless the prompt explicitly says "FULL CHECK".
- Lighthouse only when asked, and then 1 run per mode (not a median).
- Keep reports short: what changed, anything I must check, commit hash.

## Demo honesty rules
- Footer sentence, exactly, in this one place only (no other concept/demo disclaimer on the page or in meta):
  "Koncepció weboldal a VarBro portfóliójához; nem a vállalkozás hivatalos oldala. Az elérhetőségek, a vélemények és a számadatok illusztrációk."
- "Made by VarBro" pill next to it → https://varbro.pro
- No "(minta)" / "(fiktív)" / "(demó)" labels next to numbers, reviews, prices or contacts.
- Phone: +36 30 000 0000 as a tel: link.
- Demo sites show no e-mail address — phone placeholder + form only. No mailto: links. The form placeholder may be "nev@pelda.hu".
- Address: "Budapest, VII. kerület" (district only), no street or house number.
- Review authors: first name + initial (or initials), no full names.
- Social buttons are demo buttons with no links. Keep <meta name="robots" content="noindex">.
- The booking confirmation keeps saying nothing was sent (it describes behaviour, it is not a disclaimer label).
