# Design Guidelines: Psychedelic Mood Calendar

## Design Approach
**Selected Framework:** Psychedelic / Cosmic Whimsy
**Rationale:** A laid-back cosmic vibe like a lava lamp glowing in a dim room while beaded curtains sway and Deadhead bears dance at the edge of your peripheral vision.

---

## Core Design Elements

### Color Palette
**Primary Gradient:** Magenta (#FF0096) → Electric Orange (#FF6400)
**Secondary Gradient:** Ultraviolet Purple (#9B59B6) → Aqua (#00CED1)
**Accent Gradient:** Lime (#84CC16) → Golden Amber (#F59E0B)
**Cosmic Gradient:** Deep Purple (#4A1A6B) → Magenta → Electric Orange

**Background (Light):** Soft lavender-white (270° 30% 98%)
**Background (Dark):** Deep midnight purple (270° 50% 6%)

**Anchoring Hues:**
- Deep midnight for contrast and eye anchor
- Translucent color washes for layered depth

### Typography System
**Font Stack:**
- Headers: Outfit (curvy, slightly stretched sans-serif with bubble quality)
- Body: Poppins (clean geometric body font)
- Mono: Space Mono (for technical elements)

**Sizing:**
- Date Display: text-3xl → text-5xl (responsive)
- Day Name: text-sm → text-lg, tracking-[0.3em], uppercase
- Body Text: text-base with tracking-wide (0.02em)
- Labels: text-xs → text-sm, tracking-[0.2em]

**Letter Spacing:**
- Headers: 0.05em - 0.08em (generous)
- Body: 0.02em (subtle curve tension)
- Labels: 0.2em - 0.3em (maximum stretch)

### Layout System
**Container Strategy:**
- Max-width: max-w-2xl (672px) centered
- Generous padding: px-6 py-8 (mobile) → px-16 py-16 (desktop)
- Asymmetrical but intentional grids
- Overlapping layers with translucent washes

**Spacing Primitives:**
- Extra generous: gap-3 to gap-4 between elements
- Section margins: mb-10 to mb-16 (letting shapes "float")
- Inner padding: p-8 to p-14

---

## Component Library

### Buttons
**Styling:**
- Melted corners: border-radius alternating 2rem/0.5rem
- Transition: 400ms with elastic easing
- Breathing animation: subtle scale pulse (4-6s duration)
- Glow pulse on primary buttons

**States:**
- Default: Gradient border glow
- Hover: Corner morph animation
- Disabled: opacity-50, no animations

### Cards
**Styling:**
- Liquid-inspired with melted corners
- Iridescent gradient border (pink → purple → cyan)
- Background blur and translucency
- Animated gradient shift on borders

**Specifications:**
- Border glow: blur-sm, opacity-30
- Padding: p-8 → p-14
- Overflow: visible (for glow effects)

### Dialogs
**Styling:**
- Same iridescent border treatment
- Gradient glow behind content
- Warm destructive gradient for delete actions
- Generous internal spacing

### Background Elements
**Floating Orbs:**
- Blurred gradient circles
- Float animation (6s, staggered delays)
- Translucent (15-20% opacity)
- Multiple sizes: w-24 to w-40

**Cosmic Gradient:**
- Fixed background layer
- 20% opacity
- Animated gradient shift (12s)

---

## Animation System

### Core Animations
**Gradient Shift:** 8-12s ease infinite
- Drifting color transitions like liquid

**Breathe:** 4-6s ease-in-out infinite
- Subtle scale (1 → 1.02) and opacity pulse
- Applied to interactive elements

**Float:** 6s ease-in-out infinite
- Gentle Y translation (-6px)
- Staggered delays for organic feel

**Glow Pulse:** 3s ease-in-out infinite
- Box-shadow intensity fluctuation
- Pink/magenta glow color

**Liquid Wobble:** 20s ease-in-out infinite
- Border-radius morphing for organic shapes

### Transition Guidelines
- Duration: 300-600ms (slow, undulating)
- Easing: cubic-bezier(0.34, 1.56, 0.64, 1) (elastic)
- Alternative: cubic-bezier(0.25, 0.46, 0.45, 0.94) (organic)

---

## Responsive Behavior

### Mobile (< 768px)
- Full-width buttons in navigation
- Reduced animation complexity
- Generous touch targets (min 48px)
- px-6 py-8 padding

### Tablet (768px - 1024px)
- Centered button groups
- px-8 py-12 padding
- Full animation suite

### Desktop (> 1024px)
- Maximum container width
- px-16 py-16 padding
- All floating orb effects active

---

## Interaction Patterns

### Melted Corners Hover
- Border-radius morphs from 2rem/0.5rem to 0.5rem/2rem
- 400ms transition with elastic easing

### Glow Effects
- Primary buttons have constant glow pulse
- Cards have iridescent border glow
- Dialogs have background glow

### Breathing Elements
- Interactive elements subtly pulse
- Creates organic, alive feeling
- Different durations prevent synchronization

---

## Accessibility Considerations
- Sufficient contrast maintained despite gradients
- Animations respect prefers-reduced-motion
- Focus indicators with ring-2 ring-pink-500
- Semantic HTML maintained
- ARIA labels on all interactive elements

---

## Dark Mode Specifics
- Deep midnight purple background (270° 50% 6%)
- Enhanced neon glow effects
- Brighter gradient colors
- Elevated shadows with pink tint
- Increased border glow opacity
