import { getReviewRepository, getProductRepository } from '../repositories';
import { authService } from './authService';

export const MAX_FEEDBACK_LENGTH = 1000;

/**
 * Computes real average rating, count, and 5->1 distribution purely from actual reviews.
 * Zero fake ratings or placeholder counts.
 * @param {Array<Object>} reviews
 */
export function calculateRatingSummary(reviews = []) {
  const validReviews = Array.isArray(reviews) ? reviews : [];
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let totalScore = 0;
  let validCount = 0;

  for (const rev of validReviews) {
    const r = Number(rev?.rating);
    if (Number.isInteger(r) && r >= 1 && r <= 5) {
      distribution[r] += 1;
      totalScore += r;
      validCount += 1;
    }
  }

  const averageRating =
    validCount === 0 ? 0 : Math.round((totalScore / validCount) * 10) / 10;

  return {
    averageRating,
    reviewCount: validCount,
    distribution,
  };
}

/**
 * Formats ISO timestamps cleanly for review display without mocking relative text.
 */
export function formatReviewDate(isoString) {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch (e) {
    return '';
  }
}

class ReviewService {
  constructor() {
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners(payload) {
    this.listeners.forEach((listener) => {
      try {
        listener(payload);
      } catch (e) {}
    });
  }

  _requireAuthenticatedUser() {
    const user = authService.getCurrentUser();
    if (!authService.isAuthenticated(user)) {
      throw new Error('Authentication required. Please log in to submit a review.');
    }
    return user;
  }

  _validateInput({ rating, feedback }) {
    if (rating === null || rating === undefined || typeof rating === 'boolean' || rating === '') {
      throw new Error('Please select a star rating between 1 and 5.');
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new Error('Rating must be a whole number between 1 and 5.');
    }

    const cleanedFeedback = String(feedback || '').trim();
    if (!cleanedFeedback) {
      throw new Error('Please write your feedback before submitting your review.');
    }

    if (cleanedFeedback.length > MAX_FEEDBACK_LENGTH) {
      throw new Error(`Feedback cannot exceed ${MAX_FEEDBACK_LENGTH} characters.`);
    }

    return {
      rating: numericRating,
      feedback: cleanedFeedback,
    };
  }

  async _resolveValidProduct(productId) {
    if (!productId || typeof productId !== 'string') {
      throw new Error('Invalid product ID.');
    }
    const productRepo = getProductRepository();
    const product =
      (await productRepo.getById(productId)) ||
      (await productRepo.getBySlug(productId));
    if (!product) {
      throw new Error('Invalid product ID. The selected fragrance could not be found.');
    }
    return product;
  }

  async _syncProductAggregateRating(productId) {
    const reviewRepo = getReviewRepository();
    const productRepo = getProductRepository();

    const reviews = await reviewRepo.listByProduct(productId);
    const summary = calculateRatingSummary(reviews);

    try {
      await productRepo.update(productId, {
        rating: summary.reviewCount > 0 ? summary.averageRating : null,
        reviewCount: summary.reviewCount,
      });
    } catch (e) {
      // Non-fatal if product only resides dynamically; reviews repository remains truth
    }

    return { reviews, summary };
  }

  /**
   * Reads synchronous real rating aggregation for cards/headers without triggering polling.
   */
  getProductSummarySync(productId) {
    if (!productId) return calculateRatingSummary([]);
    try {
      const raw = localStorage.getItem('pj_essence_reviews_v1');
      const all = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(all)) return calculateRatingSummary([]);
      const matching = all.filter((r) => r.productId === productId);
      return calculateRatingSummary(matching);
    } catch (e) {
      return calculateRatingSummary([]);
    }
  }

  /**
   * Fetches all persisted reviews & calculated summary strictly scoped to one product.
   */
  async getProductReviews(productId) {
    const validProduct = await this._resolveValidProduct(productId);
    const reviewRepo = getReviewRepository();
    const reviews = await reviewRepo.listByProduct(validProduct.id);
    const summary = calculateRatingSummary(reviews);
    return {
      productId: validProduct.id,
      reviews,
      summary,
    };
  }

  /**
   * Fetches all reviews across all products (for Admin review moderation).
   */
  async listAllReviews() {
    const user = this._requireAuthenticatedUser();
    if (!authService.isAdmin(user)) {
      throw new Error('Unauthorized: Admin access is required to moderate all reviews.');
    }
    const reviewRepo = getReviewRepository();
    return await reviewRepo.listAll();
  }

  /**
   * Creates a new authenticated user review for a valid fragrance product.
   * Enforces 1 review per user per product and never trusts client-passed userId.
   */
  async createReview({ productId, rating, feedback }) {
    const authUser = this._requireAuthenticatedUser();
    const validated = this._validateInput({ rating, feedback });
    const validProduct = await this._resolveValidProduct(productId);

    const reviewRepo = getReviewRepository();
    const existing = await reviewRepo.getByProductAndUser(validProduct.id, authUser.id);
    if (existing) {
      throw new Error('You already reviewed this fragrance. You can edit your existing review.');
    }

    const created = await reviewRepo.create({
      productId: validProduct.id,
      productName: validProduct.name,
      productSlug: validProduct.slug,
      userId: authUser.id,
      userName: authUser.name || authUser.email,
      userEmail: authUser.email,
      rating: validated.rating,
      feedback: validated.feedback,
    });

    const { reviews, summary } = await this._syncProductAggregateRating(validProduct.id);
    this.notifyListeners({ productId: validProduct.id, reviews, summary });

    return {
      review: created,
      reviews,
      summary,
    };
  }

  /**
   * Updates the authenticated user's own review.
   * Strictly rejects attempts to edit another user's review.
   */
  async updateReview(reviewId, { rating, feedback }) {
    const authUser = this._requireAuthenticatedUser();
    const validated = this._validateInput({ rating, feedback });

    const reviewRepo = getReviewRepository();
    const existing = await reviewRepo.getById(reviewId);
    if (!existing) {
      throw new Error('Review not found.');
    }

    if (existing.userId !== authUser.id) {
      throw new Error('Unauthorized: You can only modify your own review.');
    }

    const updated = await reviewRepo.update(reviewId, validated, authUser.id);
    const { reviews, summary } = await this._syncProductAggregateRating(existing.productId);
    this.notifyListeners({ productId: existing.productId, reviews, summary });

    return {
      review: updated,
      reviews,
      summary,
    };
  }

  /**
   * Allows a user to delete their own review.
   */
  async deleteReview(reviewId) {
    const authUser = this._requireAuthenticatedUser();
    const reviewRepo = getReviewRepository();
    const existing = await reviewRepo.getById(reviewId);
    if (!existing) {
      throw new Error('Review not found.');
    }

    if (existing.userId !== authUser.id) {
      throw new Error('Unauthorized: You can only delete your own review.');
    }

    await reviewRepo.remove(reviewId, authUser);
    const { reviews, summary } = await this._syncProductAggregateRating(existing.productId);
    this.notifyListeners({ productId: existing.productId, reviews, summary });

    return { success: true, productId: existing.productId, reviews, summary };
  }

  /**
   * Admin moderation: deletes an inappropriate review and updates product aggregates.
   * Admins can delete inappropriate reviews, never fabricate ratings/feedback.
   */
  async deleteReviewByAdmin(reviewId) {
    const authUser = this._requireAuthenticatedUser();
    if (!authService.isAdmin(authUser)) {
      throw new Error('Unauthorized: Master Admin privileges required to remove reviews.');
    }

    const reviewRepo = getReviewRepository();
    const existing = await reviewRepo.getById(reviewId);
    if (!existing) {
      throw new Error('Review not found.');
    }

    await reviewRepo.remove(reviewId, authUser);
    const { reviews, summary } = await this._syncProductAggregateRating(existing.productId);
    this.notifyListeners({ productId: existing.productId, reviews, summary });

    return { success: true, productId: existing.productId, reviews, summary };
  }
}

export const reviewService = new ReviewService();
