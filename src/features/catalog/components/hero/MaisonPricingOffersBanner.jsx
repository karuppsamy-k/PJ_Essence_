import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { ProductPricingSelector } from '../../../../components/shared/ProductPricingSelector';

export function MaisonPricingOffersBanner({ product }) {
  if (!product) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-cream-light border border-bronze/35 shadow-luxury p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Synchronized Perfume & Editorial Copy */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: product.accentColor }} />
            <span className="text-[11px] uppercase tracking-[0.22em] text-bronze-dark font-bold">
              Maison Pricing &amp; Atelier Offers
            </span>
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal leading-tight">
            Acquire <span className="text-burgundy">{product.name}</span>
          </h2>

          <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed font-light">
            {product.tagline} Crafted at Extrait de Parfum concentration. Choose your preferred flacon format or explore bespoke multi-bottle offers and complimentary 5 ML tester pairings.
          </p>

          <div className="flex items-center gap-4 pt-2">
            <img
              src={product.image}
              alt={product.name}
              className="w-20 h-24 rounded-xl object-cover border border-bronze/30 bg-cream-warm shadow-sm"
            />
            <div className="space-y-1 text-xs">
              <span className="text-[10px] uppercase tracking-widest text-bronze font-semibold block">
                {product.title} • {product.gender}
              </span>
              <span className="font-serif text-base font-semibold text-charcoal block">
                {product.olfactoryProfile?.family}
              </span>
              <Link
                to={`/products/${product.slug}`}
                className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider font-semibold text-burgundy hover:underline pt-1"
              >
                <span>Full Formulation Dossier</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Data-Driven Interactive Pricing & Offers Selector */}
        <div className="lg:col-span-7 bg-cream/70 rounded-2xl border border-bronze/25 p-5 sm:p-6">
          <ProductPricingSelector product={product} compact={true} />
        </div>
      </div>
    </section>
  );
}
