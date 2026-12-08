/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Contrast tokens (docs/team/DESIGN-PRINCIPLES.md, "Colour tokens"): accent 5.52:1 on white, hover 7.07:1.
        accent: {
          DEFAULT: '#3d5be3',
          hover: '#2f4bc9',
          light: '#eef1fe',
          border: '#c5d0fa',
        },
        ink: '#1a1d23',     // headings, note names
        body: '#4a5060',    // body text, 8.05:1
        muted: '#6b7385',   // secondary text, 4.76:1 on white (replaces #7a8294 and #9aa1b1)
        line: '#e5e8ed',    // card borders only (decorative)
        control: '#858c9c', // input, select and checkbox borders, 3.37:1
        warm: {
          DEFAULT: '#d4a843',
          light: '#fdf6e7',
        },
        woodwind: '#2d9d78',
        brass: '#d48c2d',
        recorder: '#6b8dc9',
        success: { DEFAULT: '#15803d', light: '#e6f9f0' },
        error: { DEFAULT: '#b42318', light: '#fef0ef' }, // 6.1:1 on error-light,
      },
      // --font-sans / --font-mono are set on <html> by next/font in src/app/layout.js.
      // Overriding `sans` also sets Tailwind's base font for the whole page.
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        body: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', '"Fira Code"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        'card': '14px',
      },
      // max-w-prose was 65ch, and ch is the width of "0": 28% narrower in the fallback font than in Plus Jakarta
      // Sans, so every prose paragraph changed width (and re-wrapped) when the web font arrived (QA v45 Q2).
      // 47.6em is the same 65ch measured in Plus Jakarta Sans (0.732em per "0"), in a unit both fonts share.
      maxWidth: {
        prose: '47.6em',
      },
    },
  },
  plugins: [],
};
