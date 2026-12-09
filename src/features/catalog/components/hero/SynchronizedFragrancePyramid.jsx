import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Heart, Anchor, Sparkles } from 'lucide-react';

export function SynchronizedFragrancePyramid({
  product,
  interactive = true,
  className = '',
}) {
  const [activeTier, setActiveTier] = useState('heart');

  if (!product) return null;

  const topNotes = product.notes?.top || [];
  const heartNotes = product.notes?.middle || product.notes?.heart || [];
  const baseNotes = product.notes?.base || [];

  const tiers = [
    {
      id: 'top',
      title: 'Top notes:',
      label: 'Head Chamber Accord',
      notes: topNotes,
      duration: '15 – 30 Minutes',
      evolution: 'Volatile First Impression',
      description: 'Luminous opening accords greeting the atmosphere before gently yielding to the core heart.',
      color: 'text-amber-700',
    },
    {
      id: 'heart',
      title: 'Middle Notes:',
      label: 'Heart Chamber Accord',
      notes: heartNotes,
      duration: '2 – 4 Hours',
      evolution: 'Core Personality & Warmth',
      description: 'The opulent core body that blossoms as top notes settle, defining the signature contour.',
      color: 'text-burgundy',
    },
    {
      id: 'base',
      title: 'Base notes:',
      label: 'Base Foundation Accord',
      notes: baseNotes,
      duration: '6 – 24+ Hours',
      evolution: 'Fixative Sillage & Lasting Trail',
      description: 'Deep resonant woods, balsams, and fixatives that anchor the scent on skin and fabrics.',
      color: 'text-walnut',
    },
  ];

  const selectedTier = tiers.find((t) => t.id === activeTier) || tiers[1];

  return (
    <div
      id="fragrance-pyramid-section"
      className={`relative bg-white/90 backdrop-blur-md rounded-2xl sm:rounded-3xl p-5 sm:p-7 lg:p-8 border border-bronze/30 shadow-luxury max-w-6xl mx-auto ${className}`}
    >
      {/* Header bar synchronized with active perfume */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-taupe/15 pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: product.accentColor }} />
            <span className="text-[10px] uppercase tracking-[0.2em] text-bronze font-bold block">
              Olfactory Architecture · {product.name}
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl text-charcoal font-normal">
            The Classical Fragrance Pyramid
          </h2>
        </div>

        {/* Subtle duration pill indicators */}
        <div className="flex items-center gap-3 text-[11px] text-taupe-dark">
          <span className="flex items-center gap-1"><Sun className="w-3 h-3 text-bronze" /> 15–30m</span>
          <span className="text-taupe/40">•</span>
          <span className="flex items-center gap-1"><Heart className="w-3 h-3 text-burgundy" /> 2–4h</span>
          <span className="text-taupe/40">•</span>
          <span className="flex items-center gap-1"><Anchor className="w-3 h-3 text-walnut" /> 6–24h+</span>
        </div>
      </div>

      {/* Main 2-Column Layout: Compact & Perfectly Proportionate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        
        {/* LEFT COLUMN: Clean Editorial Note Accords & Horizontal Rule Pointers */}
        <div className="lg:col-span-6 space-y-3 sm:space-y-3.5">
          {tiers.map((tier) => {
            const isSelected = activeTier === tier.id;

            return (
              <motion.div
                key={`${product.id}-${tier.id}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4 }}
                whileHover={interactive ? { x: 3 } : {}}
                onClick={() => interactive && setActiveTier(tier.id)}
                className={`cursor-pointer transition-all duration-300 rounded-xl p-3.5 sm:p-4 border ${
                  isSelected
                    ? 'bg-cream-warm/80 border-bronze shadow-sm ring-1 ring-bronze/35'
                    : 'bg-white/60 border-taupe/20 hover:border-bronze/40 hover:bg-cream-light'
                }`}
              >
                {/* Pointer line label row */}
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="font-serif text-lg sm:text-xl font-medium text-bronze-dark tracking-wide whitespace-nowrap">
                    {tier.title}
                  </span>
                  <div className="h-[1.5px] flex-grow bg-gradient-to-r from-bronze-dark via-bronze to-bronze-light/50 rounded-full" />
                  <span className="text-[10px] font-semibold text-taupe-dark tracking-wider uppercase bg-cream px-2 py-0.5 rounded border border-taupe/20">
                    {tier.duration}
                  </span>
                </div>

                {/* Formatted dynamic notes */}
                <p className="font-serif text-base sm:text-lg text-charcoal leading-snug font-normal tracking-wide pl-0.5">
                  {tier.notes.join(', ')}
                </p>

                {/* Evolution subtext */}
                <div className="mt-1.5 pt-1.5 border-t border-taupe/15 flex items-center justify-between text-[11px] text-taupe-dark">
                  <span className="italic font-serif">{tier.evolution}</span>
                  {isSelected && (
                    <span className="text-burgundy font-semibold flex items-center gap-1 text-[10px]">
                      <Sparkles className="w-2.5 h-2.5 text-bronze animate-pulse" />
                      Inspecting Chamber
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* RIGHT COLUMN: ONLY the 3D Glass Pyramid Atelier View */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[340px] sm:max-w-[380px] lg:max-w-[400px] aspect-square rounded-2xl overflow-hidden border border-bronze/35 bg-charcoal shadow-xl p-2 group">
            <AnimatePresence mode="wait">
              <motion.img
                key={product.pyramidImage}
                src={product.pyramidImage}
                alt={`${product.name} 3D Glass Fragrance Pyramid with Physical Ingredients`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.5 }}
                className="w-full h-full object-contain rounded-xl drop-shadow-xl"
              />
            </AnimatePresence>

            {/* Floating Dynamic Note Overlay */}
            <div className="absolute bottom-3.5 left-3.5 right-3.5 p-3 rounded-xl bg-white/95 backdrop-blur-md border border-bronze/35 shadow-luxury">
              <div className="flex items-center justify-between text-[10px] text-taupe-dark mb-0.5">
                <span className="uppercase tracking-widest text-bronze font-semibold">
                  {selectedTier.label}
                </span>
                <span className="font-semibold text-charcoal">{selectedTier.duration}</span>
              </div>
              <h4 className="font-serif text-sm sm:text-base font-semibold text-charcoal truncate">
                {selectedTier.notes.join(', ')}
              </h4>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Accord Sensory Timeline: Compact & Elegant */}
      <div className="mt-5 pt-4 border-t border-taupe/15 grid grid-cols-1 md:grid-cols-3 gap-4 text-[11px] text-taupe-dark">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-amber-800 font-bold uppercase tracking-wider text-[10px]">
            <Sun className="w-3 h-3 text-bronze" />
            <span>Top Accord (Head Phase)</span>
          </div>
          <p className="leading-relaxed">
            Initial 15–30m. First volatile impression with {topNotes.slice(0, 2).join(' and ')}.
          </p>
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-burgundy font-bold uppercase tracking-wider text-[10px]">
            <Heart className="w-3 h-3" />
            <span>Middle Accord (Heart Phase)</span>
          </div>
          <p className="leading-relaxed">
            2 to 4h. The opulent signature body with {heartNotes.slice(0, 2).join(' and ')}.
          </p>
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-walnut font-bold uppercase tracking-wider text-[10px]">
            <Anchor className="w-3 h-3 text-walnut" />
            <span>Base Accord (Soul Phase)</span>
          </div>
          <p className="leading-relaxed">
            6 to 24h+. Deep fixative sillage trail with {baseNotes.slice(0, 2).join(' and ')}.
          </p>
        </div>
      </div>
    </div>
  );
}
