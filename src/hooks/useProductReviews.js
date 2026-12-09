import { useState, useEffect, useCallback } from 'react';
import { reviewService, calculateRatingSummary } from '../services/reviewService';

/**
 * Lightweight hook for ProductCard & Header rating badges.
 * Uses synchronous cache read + reactive updates with zero duplicate requests or polling.
 */
export function useProductRatingSummary(productId) {
  const [summary, setSummary] = useState(() =>
    reviewService.getProductSummarySync(productId)
  );

  useEffect(() => {
    setSummary(reviewService.getProductSummarySync(productId));
    return reviewService.subscribe((event) => {
      if (!event?.productId || event.productId === productId) {
        setSummary(event?.summary || reviewService.getProductSummarySync(productId));
      }
    });
  }, [productId]);

  return summary;
}

/**
 * Full hook for the Fragrance Details page reviews experience.
 * Handles loading, error, retry, real-time submission/editing updates, and product isolation.
 */
export function useProductReviews(productId) {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(() => calculateRatingSummary([]));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!productId) {
      setReviews([]);
      setSummary(calculateRatingSummary([]));
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await reviewService.getProductReviews(productId);
      setReviews(data.reviews);
      setSummary(data.summary);
    } catch (err) {
      setError('Unable to load reviews. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return reviewService.subscribe((event) => {
      if (event?.productId === productId) {
        setReviews(event.reviews || []);
        setSummary(event.summary || calculateRatingSummary(event.reviews || []));
      }
    });
  }, [productId]);

  return {
    reviews,
    summary,
    loading,
    error,
    reload: load,
  };
}
