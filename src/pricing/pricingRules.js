import { OFFER_TYPES, CURRENCY_CONFIG } from './types';

/**
 * PJ ESSENCE — CENTRAL PRICING & OFFER CONFIGURATION
 * Single Source of Truth for all sizes, prices, bundles, shipping, and 5 ML tester gifts.
 */
export const INITIAL_PRICING_RULES = {
  currency: CURRENCY_CONFIG,

  categoryDefaults: {
    ATTAR: {
      price: 699,
      volume: '12 ML Ornamental Crystal Tola',
      concentration: '100% Pure Concentrated Oil (Alcohol-Free)',
    },
    CAR_PERFUME: {
      price: 499,
      volume: '10 ML Hanging Crystal Flacon',
      diffusionDuration: '45 to 60 Days Active Diffuser',
    },
    ROOM_FRESHENER: {
      price: 549,
      volume: '250 ML Fine Micro-Mist',
    },
  },

  shipping: {
    freeThreshold: 0, // Complimentary white-glove courier across PJ Essence orders
    standardFee: 0,
    giftWrappingFee: 49,
    announcementText: 'Complimentary White-Glove Courier on All Atelier Orders',
  },

  sizes: [
    {
      id: '30ml',
      size: '30 ML',
      volumeMl: 30,
      price: 399,
      subtitle: 'Signature Size',
      description: 'Handcrafted crystal flacon with fine mist atomiseur.',
      inStock: true,
      popular: false,
    },
    {
      id: '50ml',
      size: '50 ML',
      volumeMl: 50,
      price: 650,
      subtitle: 'Grand Atelier Flacon',
      description: 'Generous collector silhouette with fluted bronze cartouche.',
      inStock: true,
      popular: true,
    },
  ],

  offers: [
    {
      id: '30ml-combo-3',
      type: OFFER_TYPES.BUNDLE,
      size: '30ml',
      title: '3 × 30 ML',
      badge: 'SAVE ₹198',
      price: 999,
      quantity: 3,
      originalPrice: 1197, // ₹399 × 3
      savings: 198, // ₹1,197 - ₹999
      enabled: true,
      featured: true,
      startDate: '',
      endDate: '',
      tagline: 'Bespoke Combination',
      description: 'Three 30 ML flacons at ₹999 (regularly ₹399 × 3 = ₹1,197).',
      testerEligible: false,
    },
    {
      id: '50ml-buy-2',
      type: OFFER_TYPES.BUY_X,
      size: '50ml',
      title: 'BUY 2',
      badge: 'SPECIAL OFFER',
      price: 650, // ₹650 EACH (NOT total)
      quantity: 2,
      originalPrice: null,
      savings: 0,
      enabled: true,
      featured: false,
      startDate: '',
      endDate: '',
      tagline: '₹650 EACH',
      description: 'Acquire 2 × 50 ML flacons at ₹650 each (₹1,300 total for two bottles).',
      testerEligible: false,
    },
    {
      id: 'two-piece-tester',
      type: OFFER_TYPES.GIFT,
      size: '30ml',
      title: '2 PIECES',
      badge: '+ FREE 5 ML TESTER',
      price: 700,
      quantity: 2,
      originalPrice: null,
      savings: 0,
      enabled: true,
      featured: true,
      startDate: '',
      endDate: '',
      tagline: 'Choose your tester',
      testerEligible: true,
      gift: {
        size: '5 ML',
        selectable: true,
        defaultId: '',
        title: 'Free 5 ML Tester',
      },
      description: 'Acquire 2 pieces at ₹700 and choose any complimentary 5 ML tester.',
    },
  ],

  // Per-product overrides managed in Admin (keyed by product ID / slug)
  productOverrides: {},

  // Eligible perfumes available for the complimentary 5 ML tester selection
  availableTesters: [
    {
      id: 'debonair',
      productId: 'prod_debonair',
      name: 'Debonair',
      identity: 'Pour Homme · Aromatic Fougere',
      notes: 'Mint · Citrus · Vanilla',
      image: '/assets/products-n/Debonair.png',
      inStock: true,
    },
    {
      id: 'cherry',
      productId: 'prod_cherry',
      name: 'Cherry',
      identity: 'Pour Femme · Fruity Floral',
      notes: 'Strawberry · Damask Rose · Amber',
      image: '/assets/products-n/Cherry.png',
      inStock: true,
    },
    {
      id: 'amaro',
      productId: 'prod_amaro',
      name: 'Amaro',
      identity: 'Unisex · Oriental Gourmand',
      notes: 'Coconut · Apricot · Sandalwood',
      image: '/assets/products-n/Amero.png',
      inStock: true,
    },
    {
      id: 'passion',
      productId: 'prod_passion',
      name: 'Passion',
      identity: 'Unisex · Royal Agarwood',
      notes: 'Passionfruit · Saffron · Oud',
      image: '/assets/products-n/Passion.png',
      inStock: true,
    },
    {
      id: 'zephyr',
      productId: 'prod_zephyr',
      name: 'Zephyr',
      identity: 'Pour Femme · Luminous Citrus',
      notes: 'Sicilian Lemon · White Rose · Cedar',
      image: '/assets/products-n/Zephyr.png',
      inStock: true,
    },
    {
      id: 'wave',
      productId: 'prod_wave',
      name: 'Wave',
      identity: 'Pour Homme · Marine Woody',
      notes: 'Aldehydes · Bergamot · Ambergris',
      image: '/assets/products-n/wave.png',
      inStock: true,
    },
    {
      id: 'sheen',
      productId: 'prod_sheen',
      name: 'Sheen',
      identity: 'Pour Femme · Gourmand Rose',
      notes: 'Bulgarian Rose · Caramel · Aged Oud',
      image: '/assets/products-n/Sheen.png',
      inStock: true,
    },
    {
      id: 'acclaim',
      productId: 'prod_acclaim',
      name: 'Acclaim',
      identity: 'Pour Homme · Modern Woody',
      notes: 'Royal Pear · Orange Blossom · Musk',
      image: '/assets/products-n/Acclaim.png',
      inStock: true,
    },
  ],
};
