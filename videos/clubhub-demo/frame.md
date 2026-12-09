---
version: "1.0"
name: "ClubHub — University Editorial Almanac (9:16 Video Frame Spec)"
description: >
  Portrait 9:16 (1080×1920) video-scale adaptation of ClubHub's University Editorial Almanac
  design system (docs/styles.css). Warm archival paper grounds, UM Malaya Navy & Brass Gold
  surface cards, Instrument Serif display headlines, Plus Jakarta Sans UI controls, and
  JetBrains Mono tabular counters, badges, and date stamps.
unit: "the frame — 1080×1920 (9:16 portrait)"
principle: "brand tokens from docs/styles.css are sacred · portrait cards scale up 2.2× for instant legibility without voiceover"

colors:
  paper: "#F6F3EC"
  paper-deep: "#EDE8DC"
  surface: "#FFFFFF"
  surface-tint: "#FAF8F3"
  ink: "#141923"
  ink-secondary: "#3F4756"
  ink-muted: "#68707E"
  rule: "#DFD8CA"
  rule-strong: "#C4BBA8"
  navy: "#12264A"
  navy-deep: "#0B1933"
  navy-soft: "#E8EDF6"
  gold: "#B68A2E"
  gold-bright: "#D4AA4F"
  gold-soft: "#F6EEDB"
  forest: "#1D6344"
  forest-soft: "#E4F1EA"
  ochre: "#965710"
  ochre-soft: "#F9EEDD"
  crimson: "#9A2A2A"
  crimson-soft: "#F9E6E6"

typography:
  kicker:        { fontFamily: "JetBrains Mono", px: 22, weight: 700, tracking: "0.14em", upper: true, color: "gold" }
  headline-xl:   { fontFamily: "Instrument Serif", px: 92, weight: 400, lineHeight: 0.98, tracking: "-0.02em", color: "ink" }
  headline:      { fontFamily: "Instrument Serif", px: 76, weight: 400, lineHeight: 1.02, tracking: "-0.015em", color: "ink" }
  card-title:    { fontFamily: "Instrument Serif", px: 48, weight: 400, lineHeight: 1.1, color: "ink" }
  ui-title:      { fontFamily: "Plus Jakarta Sans", px: 34, weight: 700, lineHeight: 1.25, color: "ink" }
  body:          { fontFamily: "Plus Jakarta Sans", px: 28, weight: 500, lineHeight: 1.42, color: "ink-secondary" }
  button:        { fontFamily: "Plus Jakarta Sans", px: 26, weight: 700, tracking: "0.01em" }
  badge:         { fontFamily: "JetBrains Mono", px: 22, weight: 700, tracking: "0.06em", upper: true }
  mono-stat:     { fontFamily: "JetBrains Mono", px: 44, weight: 700, tracking: "-0.02em", tabularNums: true }
  pagenum:       { fontFamily: "JetBrains Mono", px: 20, weight: 500, tracking: "0.1em", color: "ink-muted" }

spacing:
  pad-x: "64px"
  pad-top: "88px"
  pad-bottom: "88px"
  card-pad: "40px"
  card-gap: "24px"
  radius-sm: "10px"
  radius-md: "18px"
  radius-lg: "26px"

components:
  almanac-ground:
    background: "#F6F3EC with dual soft radial blooms (Brass Gold 16% top-left, Malaya Navy 12% bottom-right) + ruled editorial header/footer hairlines"
    description: "Universal light canvas for Student & Directory beats; deep Malaya Navy (#0B1933 → #12264A) reserved for high-contrast Member Pass & Brand Lockup moments."
  masthead-strip:
    height: "76px"
    borderBottom: "2px solid #DFD8CA"
    description: "Persistent top editorial bar carrying ClubHub crest, section kicker, and step indicator (01 / 08)."
  ui-surface-card:
    background: "#FFFFFF"
    border: "2px solid #DFD8CA"
    borderRadius: "24px"
    shadow: "0 20px 56px rgba(18, 38, 74, 0.10)"
    description: "Portrait-scaled ClubHub surface card carrying real inputs, society rows, event stamps, or admin controls."
  member-pass-card:
    background: "radial-gradient(circle at 85% 15%, rgba(212,170,79,0.22), transparent 55%), #12264A"
    border: "2px solid #B68A2E"
    borderRadius: "26px"
    textColor: "#FAF8F3"
    description: "Hero Universiti Malaya digital credential card with tier pill (Bronze / Silver / Gold), Member ID, live points counter, and progress bar."
  status-pill:
    variants: "Active / Joined / Going (#E4F1EA bg, #1D6344 text) · Gold Points (#F6EEDB bg, #965710 text) · Expiring Soon (#F9EEDD bg, #965710 text)"
    description: "High-contrast pill badges scaled to 22px JetBrains Mono so status flips read instantaneously."
  cursor-pointer:
    style: "Malaya Navy pointer arrow with Brass Gold click-ripple ring"
    description: "Guides viewer eye across multi-step UI interactions without needing voiceover."
---

# ClubHub — University Editorial Almanac (`frame.md`)

## Overview

This frame spec adapts ClubHub's **University Editorial Almanac** (`docs/styles.css`) for a 60-second, unnarrated `9:16` (`1080×1920`) motion-graphics product demo. Because there is no voiceover, typography and interactive state changes carry 100% of the story: every scene pairs one **3–6 word `Instrument Serif` headline** at the top of the portrait frame with **one large, focused Almanac UI surface** below it.

## Composition & Scale Rules

### Do
- Keep every hex color faithful to `docs/styles.css` (`#F6F3EC` archival paper, `#12264A` Malaya Navy, `#B68A2E` Brass Gold, `#1D6344` Forest Green, `#DFD8CA` editorial rules).
- Scale all web UI text and controls up for `1080×1920` video: headlines `72–96px`, card titles `42–52px`, UI body/inputs `26–32px`, mono badges `20–24px` (never under `20px`).
- Give every scene ambient depth (soft breathing gold/navy radial blooms, subtle architectural grid/hairlines, and stepfolio numbering `01 — 08`).
- Show **only UI & user workflows** — forms, digital passes, AI prompt chips, club drawers, event RSVPs, officer check-in, loyalty tier upgrades, and report downloads.

### Don't
- Never show Java source code, terminal CLI logs, array indices, or SHA-256 hash strings.
- Never shrink a `1180px`-wide desktop page into the `1080px` portrait width; stack cards vertically with generous `64px` side margins.
- Never dump all elements at `t = 0`; stagger headline → primary UI card → cursor interaction → state mutation / badge flip so the eye follows one action at a time.
