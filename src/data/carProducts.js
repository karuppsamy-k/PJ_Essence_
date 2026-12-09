import { INITIAL_PRICING_RULES } from '../pricing/pricingRules';

const DEFAULT_CAR_PRICE = INITIAL_PRICING_RULES.categoryDefaults?.CAR_PERFUME?.price || 499;

/**
 * PJ ESSENCE — AUTHENTIC HANGING CAR DIFFUSER COLLECTION
 * Derived directly from the visual campaign assets in /assets/car/
 */
export const CAR_PRODUCTS = [
  {
    id: 'prod_car_coastal_escape',
    name: 'Coastal Escape — Hanging Car Perfume',
    slug: 'car-perfume-coastal-escape',
    tagline: 'Oceanic breeze, mineral sea salt grains, sun-bleached driftwood, and coastal scallop shell accords.',
    description:
      'Turn every drive into a Mediterranean shoreline retreat. Housed in a thick faceted crystal diffuser flacon crowned with a slow-release perforated natural beechwood cap and braided deep-teal silk cord. Gradually diffuses crisp sea spray, sun-warmed driftwood, and pure sea-salt crystals across your cabin.',
    price: DEFAULT_CAR_PRICE,
    gender: 'UNISEX',
    seasonTags: ['SUMMER', 'SPRING', 'ALL_SEASON'],
    occasionTags: ['DAILY'],
    fragranceFamilies: ['Fresh', 'Woody'],
    intensity: 7,
    warmth: 3,
    freshness: 10,
    sweetness: 3,
    image: '/assets/car/coastal%20escape.png',
    notes: {
      top: ['Crisp Ocean Breeze', 'Sea Salt Crystals', 'Green Coastal Foliage'],
      heart: ['Seashell Mineral Accord', 'Sun-Warmed Pebbles'],
      base: ['Sun-Bleached Driftwood', 'Clean Coastal Ambergris'],
    },
    attributes: {
      volume: '10 ML Hanging Crystal Flacon',
      mountType: 'Braided Deep-Teal Rearview Cord & Beechwood Diffuser Cap',
      diffusionDuration: '45 to 60 Days Continuous Release',
      refillable: true,
      includedRefills: 1,
    },
  },
  {
    id: 'prod_car_sky_spark',
    name: 'Sky Spark — Hanging Car Perfume',
    slug: 'car-perfume-sky-spark',
    tagline: 'Zesty sweet orange, radiant neroli blossom, crisp rosemary needles, alpine pinecone, and sea-salt resins.',
    description:
      'Invigorate your daily commute with open-sky clarity. Suspended by a rich royal-blue braided mirror cord with a permeable solid beechwood cap, Sky Spark fills the cabin with sunlit orange citrus, blooming white neroli, green rosemary sprigs, woody pinecone, and crisp crystalline resins.',
    price: DEFAULT_CAR_PRICE,
    gender: 'UNISEX',
    seasonTags: ['ALL_SEASON', 'SPRING', 'SUMMER'],
    occasionTags: ['DAILY'],
    fragranceFamilies: ['Fresh', 'Woody'],
    intensity: 8,
    warmth: 4,
    freshness: 9,
    sweetness: 4,
    image: '/assets/car/sky%20spark.png',
    notes: {
      top: ['Sunlit Sweet Orange Wedge', 'Sparkling Citrus Zest'],
      heart: ['White Neroli Blossom', 'Crushed Green Rosemary'],
      base: ['Alpine Pine Cone', 'Crystalline Mineral Resins', 'Clean Cedar'],
    },
    attributes: {
      volume: '10 ML Hanging Crystal Flacon',
      mountType: 'Braided Royal-Blue Rearview Cord & Beechwood Diffuser Cap',
      diffusionDuration: '45 to 60 Days Continuous Release',
      refillable: true,
      includedRefills: 1,
    },
  },
];
