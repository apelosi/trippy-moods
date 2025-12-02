# Design Guidelines: Single-Day Mood Calendar

## Design Approach
**Selected Framework:** Apple HIG-inspired minimalism with Material Design touch interactions  
**Rationale:** Calendar/productivity apps benefit from clean, distraction-free interfaces that prioritize content and usability over visual flair. This approach ensures excellent readability and intuitive navigation patterns.

---

## Core Design Elements

### Typography System
- **Date Display (Prominent Header):** 
  - Desktop: text-4xl (36px), font-bold
  - Tablet: text-3xl (30px), font-bold  
  - Mobile: text-2xl (24px), font-bold
- **Day Name:** text-lg (18px), font-medium, tracking-wide, uppercase
- **Navigation Labels:** text-base (16px), font-medium
- **Content/Mood Entries:** text-base (16px), regular weight
- **Font Stack:** System fonts (Inter or SF Pro via Google Fonts) for optimal legibility

### Layout System & Spacing
**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12, 16 (limiting to these for consistency)
- Button spacing: gap-4 between navigation buttons
- Section padding: p-6 (mobile), p-8 (tablet), p-12 (desktop)
- Vertical rhythm: space-y-6 for main content sections

**Breakpoints:**
- Mobile: base (< 768px)
- Tablet: md: (768px - 1024px)  
- Desktop: lg: (> 1024px)

**Container Strategy:**
- Max-width: max-w-2xl (672px) centered for optimal single-column reading
- Full-width on mobile with px-4 padding
- Centered layout with mx-auto on larger screens

---

## Component Library

### Navigation Bar (Top)
**Layout:** Horizontal flexbox with 3 equally-sized buttons
- Mobile: Full-width buttons stacked or side-by-side (justify-between)
- Tablet/Desktop: Centered button group (max-w-md)

**Button Specifications:**
- Size: py-3 px-6 (touch-friendly 48px minimum height)
- Border: Rounded (rounded-lg)
- States: Disabled buttons get reduced opacity (opacity-40) and cursor-not-allowed
- Typography: font-medium, text-base
- Spacing: gap-2 between buttons

**Button Order:** Previous Day | Today | Next Day

### Date Display Section
**Structure:** Centered text block positioned below navigation
- Vertical spacing: mt-8 mb-6
- Hierarchy: Day name above full date
- Alignment: text-center
- Format Example: 
  ```
  MONDAY
  19 November 2024
  ```

### Mood Entry Area (Main Content)
**Layout:** Single-column content area below date
- Spacing: mt-8 from date header
- Width: Full container width with consistent padding
- Structure: Cards or sections for mood entries/data
- Card styling: rounded-xl, p-6, shadow-sm for elevation
- Vertical stacking: space-y-4 between entry cards

### Empty State (for future dates or no entries)
- Centered message: "No entries yet" or similar
- Subtle styling: opacity-60, text-sm
- Placement: Centered in main content area

---

## Responsive Behavior

### Mobile (< 768px)
- Navigation buttons: Full-width horizontal layout or stacked with w-full
- Date header: Reduced size (text-2xl)
- Compact padding: px-4, py-6
- Touch targets: Minimum 48px height for all interactive elements

### Tablet (768px - 1024px)
- Navigation: Grouped centered buttons (not full-width)
- Increased date prominence: text-3xl
- Enhanced padding: px-6, py-8

### Desktop (> 1024px)
- Maximum container width: max-w-2xl
- Largest date display: text-4xl
- Generous spacing: px-12, py-12
- Centered layout with side margins

---

## Interaction Patterns

### Button States
- **Active/Enabled:** Full opacity, interactive cursor
- **Disabled:** opacity-40, cursor-not-allowed, no hover effects
- **"Today" button:** Always enabled, acts as reset to current date

### Navigation Logic
- Previous disabled when viewing November 1, 2024
- Next disabled when viewing current date
- Smooth content transitions (no animation needed, instant date change)

---

## Accessibility Considerations
- Semantic HTML: `<button>` elements for navigation
- ARIA labels: "Go to previous day", "Go to today", "Go to next day"
- Disabled state: aria-disabled="true" on disabled buttons
- Focus indicators: Clear outline on keyboard focus (ring-2 ring-offset-2)
- Text contrast: Ensure WCAG AA compliance throughout

---

## Images
**Hero Section:** Not applicable - this is a utility app focused on calendar functionality. No hero image needed. The prominent date display serves as the visual anchor.

---

## Animation Strategy
**Minimal to None:** Instant date changes maintain focus on content. Avoid slide/fade transitions that slow down rapid navigation.