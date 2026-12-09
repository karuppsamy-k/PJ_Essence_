import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Trash2,
  Search,
  MessageSquare,
  AlertCircle,
  ExternalLink,
  Check,
  Sparkles,
} from 'lucide-react';
import { reviewService, calculateRatingSummary, formatReviewDate } from '../../../services/reviewService';
import { StarRatingDisplay } from '../../../components/shared/ProductReviewsSection';

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState('ALL');
  const [productFilter, setProductFilter] = useState('ALL');
  const [deletingId, setDeletingId] = useState(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const all = await reviewService.listAllReviews();
      setReviews(all);
    } catch (err) {
      setError(err.message || 'Unable to load customer reviews.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
    return reviewService.subscribe(() => {
      loadReviews();
    });
  }, [loadReviews]);

  const handleDeleteReview = async (review) => {
    if (
      !window.confirm(
        `Delete this ${review.rating}-star review by "${review.userName}" on "${review.productName || review.productId}"? This will immediately recalculate the product's rating.`
      )
    ) {
      return;
    }

    setDeletingId(review.id);
    setError('');
    setStatusMessage('');
    try {
      await reviewService.deleteReviewByAdmin(review.id);
      setStatusMessage(
        `Removed review by ${review.userName} and updated product rating aggregate.`
      );
      await loadReviews();
    } catch (err) {
      setError(err.message || 'Failed to delete review.');
    } finally {
      setDeletingId(null);
    }
  };

  const distinctProducts = useMemo(() => {
    const map = new Map();
    reviews.forEach((r) => {
      if (r.productId && !map.has(r.productId)) {
        map.set(r.productId, r.productName || r.productId);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (ratingFilter !== 'ALL' && Number(r.rating) !== Number(ratingFilter)) {
        return false;
      }
      if (productFilter !== 'ALL' && r.productId !== productFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          (r.productName || '').toLowerCase().includes(q) ||
          (r.userName || '').toLowerCase().includes(q) ||
          (r.userEmail || '').toLowerCase().includes(q) ||
          (r.feedback || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [reviews, ratingFilter, productFilter, searchQuery]);

  const overallStats = useMemo(() => calculateRatingSummary(reviews), [reviews]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-bronze font-semibold">
            <MessageSquare className="w-4 h-4 text-burgundy" />
            <span>Authenticity &amp; Moderation</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal font-semibold mt-0.5">
            Customer Review Moderation
          </h1>
          <p className="text-xs text-taupe-dark mt-1">
            Inspect verified customer ratings and feedback across all fragrances. Removing a review automatically updates the product&apos;s rating aggregate.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="flex items-center gap-4 px-5 py-3 rounded-2xl bg-white border border-bronze/30 shadow-xs text-xs">
          <div>
            <span className="text-taupe-dark uppercase tracking-wider text-[10px] block">Total Reviews</span>
            <span className="font-serif text-xl font-bold text-charcoal">{overallStats.reviewCount}</span>
          </div>
          <span className="h-8 w-[1px] bg-taupe/25" />
          <div>
            <span className="text-taupe-dark uppercase tracking-wider text-[10px] block">Overall Avg</span>
            <span className="font-serif text-xl font-bold text-burgundy">
              {overallStats.reviewCount > 0 ? `${overallStats.averageRating.toFixed(1)} ★` : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Banners */}
      {statusMessage && (
        <div className="p-4 rounded-xl bg-cream-warm border border-bronze text-walnut text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-burgundy flex-shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-bronze/25 p-4 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-taupe-dark" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by fragrance, user, email, or feedback..."
            className="w-full pl-10 pr-4 py-1.5 rounded-lg border border-taupe/30 bg-cream/30 text-xs focus:ring-burgundy"
          />
        </div>

        <select
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-taupe/30 bg-cream/30 text-xs font-medium text-charcoal focus:ring-burgundy"
        >
          <option value="ALL">All Fragrances ({distinctProducts.length})</option>
          {distinctProducts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 flex-wrap">
          {['ALL', '5', '4', '3', '2', '1'].map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setRatingFilter(tier)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                ratingFilter === tier
                  ? 'bg-burgundy text-cream shadow-xs'
                  : 'bg-cream-warm/70 text-charcoal hover:bg-cream border border-taupe/20'
              }`}
            >
              {tier === 'ALL' ? 'All Ratings' : `${tier} ★`}
            </button>
          ))}
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-2xl border border-bronze/25 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-warm/80 text-taupe-dark uppercase tracking-wider text-[10px] border-b border-taupe/20">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">User</th>
                <th className="p-4">Rating</th>
                <th className="p-4">Feedback</th>
                <th className="p-4">Date</th>
                <th className="p-4 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-taupe/10">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-taupe-dark">
                    <Sparkles className="w-5 h-5 text-bronze animate-pulse mx-auto mb-2" />
                    Loading customer reviews...
                  </td>
                </tr>
              ) : filteredReviews.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-taupe-dark space-y-1">
                    <p className="font-serif text-lg text-charcoal">
                      {reviews.length === 0
                        ? 'No customer reviews have been submitted yet.'
                        : 'No reviews match the active filters.'}
                    </p>
                    <p className="text-xs text-taupe-dark">
                      Reviews submitted by authenticated customers will appear here for oversight.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredReviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-cream/30 transition-colors align-top">
                    <td className="p-4 whitespace-nowrap">
                      <span className="font-serif font-bold text-charcoal text-sm block">
                        {rev.productName || rev.productId}
                      </span>
                      {rev.productSlug && (
                        <Link
                          to={`/products/${rev.productSlug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-[11px] text-burgundy hover:underline mt-0.5"
                        >
                          <span>View Product</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </td>

                    <td className="p-4">
                      <span className="font-semibold text-charcoal block">{rev.userName}</span>
                      <span className="text-[11px] text-taupe-dark block">{rev.userEmail || rev.userId}</span>
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <StarRatingDisplay rating={rev.rating} size="w-3.5 h-3.5" />
                        <span className="font-bold text-charcoal">{rev.rating}/5</span>
                      </div>
                    </td>

                    <td className="p-4 max-w-md">
                      <p className="text-xs text-charcoal leading-relaxed break-words whitespace-pre-wrap">
                        {rev.feedback}
                      </p>
                    </td>

                    <td className="p-4 whitespace-nowrap text-taupe-dark">
                      <span className="block text-charcoal font-medium">
                        {formatReviewDate(rev.createdAt)}
                      </span>
                      {rev.updatedAt && (
                        <span className="text-[10px] text-bronze-dark block">
                          Edited: {formatReviewDate(rev.updatedAt)}
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={deletingId === rev.id}
                        onClick={() => handleDeleteReview(rev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
                        title="Delete inappropriate review"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{deletingId === rev.id ? 'Removing...' : 'Delete'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
