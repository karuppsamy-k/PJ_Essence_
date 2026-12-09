/**
 * Review Repository (LocalStorage / In-Memory Persistent Implementation)
 * Starts empty (zero mock reviews or fake customer data).
 * Enforces unique (productId, userId) constraint and strict record-level ownership verification.
 */

const REVIEWS_STORAGE_KEY = 'pj_essence_reviews_v1';

function readStoredReviews() {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

function writeStoredReviews(reviews) {
  try {
    localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
  } catch (e) {}
}

export function createMockReviewRepository() {
  const getReviews = () => readStoredReviews();

  return {
    async listByProduct(productId) {
      await new Promise((r) => setTimeout(r, 30));
      const all = getReviews();
      return all
        .filter((rev) => rev.productId === productId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async listAll() {
      await new Promise((r) => setTimeout(r, 30));
      const all = getReviews();
      return [...all].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    },

    async getById(id) {
      return getReviews().find((rev) => rev.id === id) || null;
    },

    async getByProductAndUser(productId, userId) {
      if (!productId || !userId) return null;
      return (
        getReviews().find(
          (rev) => rev.productId === productId && rev.userId === userId
        ) || null
      );
    },

    async create(reviewPayload) {
      await new Promise((r) => setTimeout(r, 40));
      const reviews = getReviews();

      // Enforce one review per user per product at repository layer
      const duplicate = reviews.find(
        (r) =>
          r.productId === reviewPayload.productId &&
          r.userId === reviewPayload.userId
      );
      if (duplicate) {
        throw new Error('Duplicate review: You have already reviewed this fragrance.');
      }

      const nowIso = new Date().toISOString();
      const newReview = {
        id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        productId: String(reviewPayload.productId),
        productName: String(reviewPayload.productName || ''),
        productSlug: String(reviewPayload.productSlug || ''),
        userId: String(reviewPayload.userId),
        userName: String(reviewPayload.userName || 'Verified Member'),
        userEmail: String(reviewPayload.userEmail || ''),
        rating: Number(reviewPayload.rating),
        feedback: String(reviewPayload.feedback || '').trim(),
        createdAt: nowIso,
        updatedAt: null,
      };

      const next = [newReview, ...reviews];
      writeStoredReviews(next);
      return newReview;
    },

    async update(id, { rating, feedback }, actingUserId) {
      await new Promise((r) => setTimeout(r, 40));
      const reviews = getReviews();
      const index = reviews.findIndex((r) => r.id === id);
      if (index === -1) {
        throw new Error('Review not found.');
      }

      const existing = reviews[index];
      // Strict ownership check inside repository layer
      if (!actingUserId || existing.userId !== actingUserId) {
        throw new Error('Unauthorized: You can only modify your own review.');
      }

      const updated = {
        ...existing,
        rating: Number(rating),
        feedback: String(feedback || '').trim(),
        updatedAt: new Date().toISOString(),
      };

      reviews[index] = updated;
      writeStoredReviews(reviews);
      return updated;
    },

    async remove(id, actingUser) {
      await new Promise((r) => setTimeout(r, 40));
      const reviews = getReviews();
      const existing = reviews.find((r) => r.id === id);
      if (!existing) {
        throw new Error('Review not found.');
      }

      const isOwner = actingUser?.id && existing.userId === actingUser.id;
      const isAdmin = actingUser?.role === 'ADMIN' && !actingUser?.isGuest;

      if (!isOwner && !isAdmin) {
        throw new Error('Unauthorized: You do not have permission to delete this review.');
      }

      const next = reviews.filter((r) => r.id !== id);
      writeStoredReviews(next);
      return { success: true, deleted: existing };
    },
  };
}
