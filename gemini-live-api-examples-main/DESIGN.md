# Design System: Blen AI Platform

This document serves as the single source of truth for the application's design system. It details the brand aesthetics, colors, typography, layout rules, and component styles extracted from the Stitch project.

## 1. Brand & Style
This design system is built on the principles of **high-end minimalism** and **functional clarity**. It is tailored for a professional AI interview environment where the UI must disappear to allow the conversation and candidate data to take center stage. The aesthetic is "Executive Technical"—combining the reliability of traditional enterprise software with the forward-leaning precision of artificial intelligence.

## 2. Color Palette

### Primary Colors
Used for primary text, navigation backgrounds, and high-level structural elements.
- **Primary**: `#000000`
- **Primary Container (Deep Navy)**: `#131b2e`
- **On Primary**: `#ffffff`
- **On Primary Container**: `#7c839b`
- **Primary Fixed**: `#dae2fd`

### Secondary Colors
Used for supporting text, borders, and secondary icons.
- **Secondary**: `#515f74`
- **On Secondary**: `#ffffff`
- **Secondary Container**: `#d5e3fd`
- **On Secondary Container**: `#57657b`

### Accent Colors (Tertiary)
Reserved exclusively for "AI-driven" moments: the active recording indicator, AI-generated insights, and primary call-to-action buttons.
- **Tertiary**: `#000000`
- **Tertiary Container (Deep Cyan/Teal)**: `#001f26`
- **On Tertiary Container (Sharp Cyan)**: `#0090a9`
- **Tertiary Fixed**: `#acedff`

### Background & Surface Colors
Neutral foundations used to differentiate the page canvas from white surface cards.
- **Background**: `#f7f9fb` (Slate Ice)
- **Surface**: `#f7f9fb`
- **Surface Container Lowest**: `#ffffff` (Pure White, used for cards)
- **Surface Container Low**: `#f2f4f6`
- **Surface Container**: `#eceef0`
- **Surface Container High**: `#e6e8ea`
- **Surface Container Highest**: `#e0e3e5`
- **On Surface (Primary Text)**: `#191c1e`
- **On Surface Variant (Secondary Text)**: `#45464d`

### Semantic Colors
- **Error**: `#ba1a1a`
- **On Error**: `#ffffff`
- **Error Container**: `#ffdad6`
- **On Error Container**: `#93000a`
- *(Note: Success and Warning colors use contextual application defaults as they are not explicitly overridden, typically mapping to Green and Orange/Yellow hues).*

## 3. Typography

### Font Families
- **Headline & Body**: `Inter`
- **Labels & Metadata**: `JetBrains Mono`

### Font Weights
- **Regular**: 400
- **Medium**: 500
- **Semi-Bold**: 600
- **Bold**: 700

### Typography Scale
- **Display Large**: 48px, Bold (700), Line Height: 56px, Tracking: -0.02em
- **Headline Large**: 32px, Semi-Bold (600), Line Height: 40px, Tracking: -0.01em
- **Headline Large (Mobile)**: 24px, Semi-Bold (600), Line Height: 32px
- **Headline Medium**: 24px, Semi-Bold (600), Line Height: 32px
- **Body Large**: 18px, Regular (400), Line Height: 28px
- **Body Medium**: 16px, Regular (400), Line Height: 24px
- **Label Medium**: 14px, Medium (500), Line Height: 20px, Tracking: 0.02em (`JetBrains Mono`)
- **Caption**: 12px, Medium (500), Line Height: 16px

## 4. Spacing, Layout & Shadows

### Spacing Scale
Based on a strict 8px linear scale.
- **Base (1x)**: 8px
- **Mobile Margin**: 16px
- **Gutter**: 24px
- **Desktop Margin**: 40px
- **Container Max Width**: 1200px

### Border Radius (Roundedness)
The shape language is "Soft" to align with professional, slightly rigid enterprise tools.
- **sm**: 0.125rem (2px)
- **DEFAULT**: 0.25rem (4px) *(Standard for buttons, inputs, small UI components)*
- **md**: 0.375rem (6px)
- **lg**: 0.5rem (8px) *(Large radius for cards and modal containers)*
- **xl**: 0.75rem (12px)
- **full**: 9999px *(Pills, Avatars)*

### Shadows & Elevation
Minimalist profile. Elevation is communicated through low-contrast shadows and tonal layering rather than heavy gradients.
- **Ambient Shadow**: `0px 4px 20px rgba(15, 23, 42, 0.04)`. Creates a subtle, natural lift for cards.
- **Focus State**: No increased shadow depth; instead, use a 1px Cyan border (`#0090a9`) when an element is focused (e.g., a selected candidate card).
- **Surface Backgrounds**: `bg-surface-bright/80 backdrop-blur-xl` is used for glassmorphic fixed headers and nav bars.

### Layout Rules & Responsive Breakpoints
- **Grid System**: Fixed-fluid hybrid grid.
- **Desktop Breakpoint**: 12-column grid with 24px gutters. Use wide margins (40px+) to isolate the central "Interview Stage". Maximum width is capped at 1200px.
- **Mobile Breakpoint**: 4-column grid. Focus shifts to a single-stack view with 16px margins where video or transcript occupies the top 40% of the viewport.

## 5. UI Components

### Button Styles
- **Primary**: Deep Navy background (`#131b2e` or `bg-primary`) with White text. Sharp corners (4px radius).
- **AI-Action**: Cyan background (`#0090a9` or `bg-on-tertiary-container`) with Deep Navy text. Used for "Analyze" or "Start Interview".
- **Ghost**: Transparent background with Slate Gray border (`outline`).

### Card Styles
- Pure white background (`surface-container-lowest` / `#ffffff`) with the "Ambient" shadow. No borders.
- Headers within cards use a 1px Slate-100 (`surface-container-high` / `#e6e8ea`) bottom border for separation.

### Input Styles
- Subtle 1px Slate-200 border. On focus, the border transitions to Cyan (`#0090a9`) with no outer glow.
- Labels use **JetBrains Mono** in Capsule format (all-caps, small size).

### Icon Sizing
Icons use standard sizes tailored to visual hierarchy:
- **Small**: 16px
- **Standard**: 18px, 24px
- **Large**: 32px

### Animation Principles
- **Micro-animations**: Used for interactive feedback.
- **Audio Visualizer**: Uses thin vertical Cyan bars that animate based on voice input (`animate-[bounce_...]`), reinforcing the active AI presence.
- **Pulse Indicators**: `animate-pulse` on active elements like recording dots to grab attention without distraction.
- **Ripple Effect**: Subtle `animate-ping` ripples on button clicks or transitions (`active:scale-[0.98]`, `hover:scale-110` on icons).
