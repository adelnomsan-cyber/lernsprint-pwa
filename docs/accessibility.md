# Accessibility: what was checked

Target: WCAG 2.2 AA, as the specification asks. This records checks and findings; it is not a
certification.

## Implemented

- Landmarks: `header`, `nav` with `aria-label`, `main` with `id="main-content"`, `footer`.
- Skip link as the first focusable element, moving focus to the main region.
- One `h1` per screen; route changes move focus to the new `h1` and update the document title.
- Every form control has a visible `<label>`; hints and errors are linked with `aria-describedby`;
  errors use `role="alert"` and `aria-invalid`.
- Destructive actions use a native `<dialog>` (focus trap, Escape, inert background) with focus on
  the non-destructive choice.
- Grading is announced in a polite live region; import results and search counts too.
- Rating buttons show the resulting interval in text, so colour is never the only signal.
- The pronunciation button is a real `<button>` with an accessible name that includes the term
  ("Aussprache abspielen: die Schnittstelle"), a decorative icon hidden from screen readers, and it
  is only rendered when the device can actually speak.
- The bar chart is decorative (`aria-hidden`) with the same numbers in a visually hidden table and a
  visible text summary.
- Visible focus ring (`:focus-visible`, 3 px, 7.28:1 against the surface); buttons and inputs are at
  least 2.75 rem high.
- Reduced motion: `prefers-reduced-motion` is respected and the settings switch forces it through
  `html[data-reduced-motion="true"]`.
- Responsive down to 390 px width, no horizontal scrolling.

## Automated results

- `tests/a11y.test.tsx`: axe in jsdom on home, review (before and after reveal), decks, progress,
  import/export. No serious or critical findings. `color-contrast` is disabled there because jsdom
  has no layout engine.
- `e2e/a11y.spec.ts`: axe in Chromium with the WCAG 2.2 AA rule tags, including colour contrast, on
  the same screens. No serious or critical findings.
- `scripts/check-contrast.mjs`: 14 token pairs, all above the thresholds; lowest text ratio 7.53:1.

## Manual checks (recorded)

Chromium 161, keyboard only, plus 200 percent browser zoom:

| Check | Result |
| --- | --- |
| Tab through home, review, grade | Focus order follows the visual order, focus always visible, no trap outside the dialog |
| Space reveals, 1-4 grades | Works while focus is inside the review card; buttons keep their native behaviour |
| Import flow without a mouse | File input, conflict radios and the apply button are reachable and operable |
| Dialog (delete deck / delete all data) | Focus starts on Cancel, Escape closes, background is not reachable |
| 200 percent zoom, 390 px width | Nothing cut off, navigation wraps, cards stay readable |
| Language switch DE to EN | `lang` changes, all visible labels change, no mixed-language leftovers |
| Reduced motion | Animations off with the OS preference and with the switch on |

## Known gaps

- No screen reader session (NVDA/JAWS/VoiceOver) was recorded.
- The visually hidden table is a data alternative for the chart, not a described trend.
- Focus moves to the `h1` on route change, which some users find abrupt; it was chosen over leaving
  focus on the clicked navigation link.
