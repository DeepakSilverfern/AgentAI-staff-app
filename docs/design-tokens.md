# Design tokens: Resident Services AI Platform

Source: docs/mockup/resident-services-redesign.html (redesigned UI, replaces resident-services-mockup.html for visuals;
the old mockup remains the behaviour reference). Every project builds its own tokens file from these values
(Next.js: src/styles/tokens.css, Flutter: lib/core/theme/tokens.dart). Do not invent new colours, fonts or sizes.

## Colour roles

Mockup names in brackets. The redesign is light-only; dark values keep the previous dark palette retuned to the blue accent.

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| bg | #F2F5FB | #070B14 | Page background |
| surface | #FFFFFF | #0E1526 | Cards, panels, bubbles, inputs |
| sunk | #F6F8FC | #0A101E | Inset areas, chat log, table headers, inner boxes |
| ink | #0D1530 | #E8EDF7 | Main text |
| ink-2 | #2A3352 | #C5CEE3 | Text in neutral pills and tags |
| muted | #6B7591 | #8D99B5 | Secondary text, labels |
| line | #E3E8F1 | #1D2742 | Borders |
| line-2 | #EDF1F7 | #172036 | Dividers inside cards, list rows |
| primary (gulf) | #2F6BFF | #5B8CFF | Buttons, links, my chat bubble, current nav item, trace |
| primary-hover | #215BEB | #7AA2FF | Primary hover |
| primary-soft (gulf-2) | #EAF0FF | #17234B | Chips, info pills, focus ring, selected backgrounds |
| primary-line (gulf-3) | #C9D8FF | rgba(91,140,255,.35) | Hover borders, dashed drop zones, trace box border |
| navy | #0E1A4B | #0A101E | Side navigation, agent pill, agent log panel, toast |
| navy-2 / navy-3 | #16245F / #1E2E70 | #111A30 / #17234B | Signed-in user block / agent pill inside navy |
| navy-label | #8DB0FF | #8DB0FF | Labels and agent pill text on navy |
| navy-mute | #9AA6CC | #8D99B5 | Secondary text on navy; nav items #A9B4D8 |
| agent | #2F6BFF | #5B8CFF | Agent trace segments and agent text |
| warning (saffron) | #E39A1C | #F5B95A | Waiting states, human hand-off |
| warning-soft / warning-ink | #FFF4E0 / #8A5806 | #2A2013 / #F7CD86 | Amber pill and tile |
| danger (coral) | #E5484D | #FF7A6B | Urgent, overdue, rejected, recording mic |
| danger-soft | #FDECEC | #3A1A1D | Danger pill and banner background |
| success (leaf) | #1E9E5A | #4ADE9A | Done, approved, checked in |
| success-soft | #E3F6EB | #0F2E23 | Success pill background |
| success-bright | #3DD68C | #4ADE9A | Live dots on navy |
| badge | #F0506E | #F0506E | Count badges |

Gradients: brand mark and voice button linear-gradient(135deg, #3D78FF, #2456E0); AI orb radial-gradient(circle at 30% 25%, #8DB4FF, #2F6BFF 55%, #1B3FB8). User avatar linear-gradient(135deg, #F3A6C8, #B98CF0) with white initials; the top-bar avatar has a 3 px surface ring plus a 1 px line ring (primary 2 px ring on hover/open).

## Typography

| Role | Font | Weight | Size / line height |
| --- | --- | --- | --- |
| Page title | Plus Jakarta Sans | 800 | 26 px / 1.2, letter-spacing -.028em (22 px on phones) |
| Heading (card titles) | Plus Jakarta Sans | 700 | 15.5–19 px / 1.2, letter-spacing -.018em |
| Body | Plus Jakarta Sans | 400 | 14.5 px / 1.5 |
| Bold text | Plus Jakarta Sans | 650 | — |
| Eyebrow / table header / field label | JetBrains Mono | 500 | 10.5–11 px, uppercase, letter-spacing .06–.08em |
| Timestamps, IDs, sources | JetBrains Mono | 500 | 11–12.5 px |
| KPI number | Plus Jakarta Sans | 800 | 38 px / 1, letter-spacing -.035em (30 px on phones) |
Fallbacks: "Segoe UI", system-ui, sans-serif; mono: ui-monospace, Menlo. Arabic: Noto Sans Arabic / Noto Kufi Arabic.

## Shape and spacing

- Radii: inputs and buttons 12 px (small 10 px), inner boxes 12 px, cards and panels 16 px, chat panel / dialogs / voice panel 22 px, pills, chips and composer fully rounded.
- Chat bubbles: mine 20/20/6/20, agent 6/18/18/18.
- Spacing scale (px): 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 40. Card padding 16 × 18, page padding 26 (16 × 14 on phones).
- Shadows: cards 0 1px 2px rgba(16,30,80,.04), 0 4px 14px -6px rgba(16,30,80,.08); floating 0 24px 60px -24px rgba(16,30,80,.35); primary button 0 6px 16px -8px rgba(47,107,255,.7).
- Focus: border primary + 0 0 0 3px primary-soft.
- Touch targets: minimum 44 px web, 48 px mobile.

## App shell

- Resident and admin portals: 252 px navy side navigation (brand mark + name, mono portal label, nav items 14.5 px semibold with 12 px radius; current item = primary fill + white text + blue glow; signed-in user block at the bottom). Collapses to an 80 px icon rail under 1100 px and to a bottom tab bar under 760 px.
- Staff and concierge portals: no side navigation; brand mark + name + mono portal label sit at the left of the top bar.
- Top bar: 68 px, surface at 88% with 12 px blur, bottom border line; page title 16 px / 750.
- Main content max width 1480 px.

## Signature components

- Agent trace: 5 segments (14 x 4 px, radius 3, gap 3) for Understand, Check, Decide, Execute, Follow through; filled segments primary, unfilled primary-line; mono uppercase label; details box primary-soft tint with 1.5 px dashed primary-line border and green check bullets.
- Agent pill: navy background, navy-label mono 11 px text, green live dot.
- Status pills: 12 px / 650, fully rounded; info, success, danger, warning (amber), neutral (sunk + line border), "Sample" (dashed border, muted).
- KPI tile: card with 38 px / 800 number and a 3 px primary-soft accent bar on the bottom edge (danger when alerting).
- Agent log panel: navy card, mono lowercase heading, pulsing green live dot.
- Chat: my bubble primary; agent bubble surface with line border and a header row (mono agent name + green dot); every message has a round 28 px play/stop button; composer is a pill input with a 42 px round send button.
- Voice: floating 58 px round gradient mic button bottom-right; recording state = danger colour with pulsing ring.
