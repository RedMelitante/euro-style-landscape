// Cost guides (/guides/<slug>, SEO update Nov 27–Dec 1 2026). SEO values from the comment at the top of each
// design/guide-*.dc.html; page bodies in src/components/pages/guide-<key>.astro. No dollar figures, on purpose.

export type Guide = {
  /** URL segment: /guides/<slug> */
  slug: string;
  /** Page body: src/components/pages/guide-<key>.astro; also the quote form's source "guide-<key>". */
  key: string;
  title: string;
  description: string;
  /** Article headline and breadcrumb name in the JSON-LD. */
  headline: string;
};

export const guides: Guide[] = [
  {
    slug: 'french-drain-cost-nj',
    key: 'french-drain-cost',
    title: 'French Drain Cost in NJ | Eurostyle Landscape',
    description: 'What affects the cost of a French drain in New Jersey: length, depth, soil, where the water goes and access. Get a free written quote from Eurostyle Landscape.',
    headline: 'French drain cost in NJ',
  },
  {
    slug: 'retaining-wall-cost-nj',
    key: 'retaining-wall-cost',
    title: 'Retaining Wall Cost in NJ | Eurostyle Landscape',
    description: 'What affects the cost of a retaining wall in New Jersey: height, length, materials, base and drainage, and access. Get a free written quote from Eurostyle Landscape.',
    headline: 'Retaining wall cost in NJ',
  },
  {
    slug: 'paver-patio-cost-nj',
    key: 'paver-patio-cost',
    title: 'Paver Patio Cost in NJ | Eurostyle Landscape',
    description: 'What affects the cost of a paver patio in New Jersey: size, shape, pavers, base preparation, steps and extras. Get a free written quote from Eurostyle Landscape.',
    headline: 'Paver patio cost in NJ',
  },
];

export const guideHref = (slug: string) => `/guides/${slug}`;
