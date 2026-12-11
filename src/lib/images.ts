// How wide each kind of content image shows, for the `sizes` attribute (UR-022). The browser uses this to
// pick the smallest copy that still looks sharp on that screen. Measured in a browser from the layout in
// src/styles/site.css and the framework's containers (960, 1152 and 1344 px wide from 1024, 1216 and
// 1408 px): change these when a section's layout changes.
export const SIZES = {
  // Hero: the column beside the text (5 of 12) from 769 px; full width on phones.
  hero: "(min-width: 1408px) 523px, (min-width: 1216px) 443px, (min-width: 1024px) 363px, (min-width: 769px) calc(42vw - 60px), calc(100vw - 32px)",
  // Text and image: half the container from 769 px.
  media: "(min-width: 1408px) 640px, (min-width: 1216px) 544px, (min-width: 1024px) 448px, (min-width: 769px) calc(50vw - 56px), calc(100vw - 32px)",
  // News cards: three across from 1024 px, two from 769 px.
  card: "(min-width: 1408px) 430px, (min-width: 1216px) 366px, (min-width: 1024px) 302px, (min-width: 769px) calc(50vw - 38px), calc(100vw - 34px)",
  // A news post's own image: the article column.
  post: "(min-width: 1408px) 1344px, (min-width: 1216px) 1152px, (min-width: 688px) 655px, calc(100vw - 32px)",
} as const;
