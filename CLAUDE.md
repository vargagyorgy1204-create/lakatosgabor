## Testing speed (default = FAST)
- After a change: one screenshot at 1440x900 and one at 390x844 of the changed section, plus a console-error check. That's it.
- NO Lighthouse, NO frame sequences/videos, NO extra viewports unless the prompt explicitly says "FULL CHECK".
- Lighthouse only when asked, and then 1 run per mode (not a median).
- Keep reports short: what changed, anything I must check, commit hash.
