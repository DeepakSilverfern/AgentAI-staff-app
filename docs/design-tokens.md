# Design tokens: Resident Services AI Platform

Source: docs/mockup/resident-services-mockup.html. Every project builds its own tokens file from these values
(Next.js: src/styles/tokens.css, Flutter: lib/core/theme/tokens.dart). Do not invent new colours, fonts or sizes.

## Colour roles

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| bg | #F4F6FA | #070B14 | Page background |
| surface | #FFFFFF | #0E1526 | Cards, panels, bubbles, inputs |
| sunk | #F7F9FC | #0A101E | Inset areas, chat log, inner boxes |
| ink | #0F1B2D | #E8EDF7 | Main text |
| muted | #5B6B82 | #8D99B5 | Secondary text, labels |
| line | #E1E7EF | #1D2742 | Borders, dividers |
| primary | #16325C | #5B8CFF | Buttons, links, my chat bubbles, selected states |
| on-primary | #FFFFFF | #FFFFFF | Text on primary |
| primary-soft | #E8EEF7 | #17234B | Info pills, selected backgrounds |
| agent | #B08A47 | #F5B95A | Everything an AI agent did: agent pill, trace bar, counts |
| agent-soft | #F7F1E6 | #2A2013 | Agent pill background, trace details box |
| agent-ink | #6F5320 | #F7CD86 | Text on agent-soft |
| danger | #C0392B | #FF7A6B | Urgent, overdue, rejected, recording mic |
| danger-soft | #FCEBE9 | #3A1A1D | Danger pill and banner background |
| success | #1F7A4D | #4ADE9A | Done, approved, checked in |
| success-soft | #E6F4EC | #0F2E23 | Success pill background |
| frame | #0F1B2D | #000000 | Phone frame in demos only |

Dark-mode extras:
- Primary actions use a gradient: linear-gradient(135deg, #5B8CFF, #7A5CFF) with white text and shadow 0 8px 22px -10px rgba(98,120,255,.75).
- Page background has two soft glows: radial-gradient(1100px 560px at 8% -12%, rgba(91,140,255,.16), transparent 62%) and radial-gradient(900px 520px at 100% -5%, rgba(123,92,255,.10), transparent 60%).
- Cards: subtle top highlight (inset 0 1px 0 rgba(255,255,255,.04)) and shadow 0 10px 30px -18px rgba(0,0,0,.8); borders rgba(255,255,255,.07).
- Top bar: rgba(10,16,30,.78) with 14 px backdrop blur.
- Pill text in dark: info #9DB8FF, success #6EE7B0, danger #FF9A8E, agent #F7CD86.

## Typography

| Role | Font | Weight | Size / line height |
| --- | --- | --- | --- |
| Display (h1, page titles) | Plus Jakarta Sans | 650 | 28 px / 1.15 |
| Heading (h2/h3, card titles) | Plus Jakarta Sans | 650 | 15.5–22 px / 1.15 |
| Body | Inter | 400 | 15 px / 1.5 |
| Small / labels | Inter | 500–600 | 12–13.5 px |
| KPI number | Plus Jakarta Sans | 750 | 34 px / 1 |
Fallbacks: "Segoe UI", system-ui, sans-serif. Arabic: use Noto Sans Arabic / Noto Kufi Arabic with the same weights.

## Shape and spacing

- Radii: inputs 10 px, buttons 10 px (small 8 px), cards 14 px, panels 16 px, phone sheets 18 px, pills and chips fully rounded.
- Spacing scale (px): 4, 6, 8, 10, 12, 14, 16, 18, 22, 28. Card padding 14, panel padding 16, page padding 20–22.
- Shadows (light): cards 0 1px 2px rgba(15,27,45,.04); floating panels 0 24px 60px -20px rgba(15,27,45,.45).
- Touch targets: minimum 44 px web, 48 px mobile.

## Signature components

- Agent trace: 5 segments (16 x 5 px, radius 3, gap 3) for Understand, Check, Decide, Execute, Follow through; filled segments use agent colour; while live they pulse left to right; expands to show each step and the policy source.
- Agent pill: agent-soft background, agent-ink text, 12 px semibold, "<Agent> agent".
- Status pills: info (primary-soft), success, danger, agent, and "Sample" (dashed border, muted) for demo figures.
- Chat: my bubble primary (dark: gradient) with 16/16/4/16 radius; agent bubble surface with 4/16/16/16 radius; every message has a round 28 px play/stop button.
- Voice: floating 58 px round mic button bottom-right; recording state = danger colour with pulsing ring.
