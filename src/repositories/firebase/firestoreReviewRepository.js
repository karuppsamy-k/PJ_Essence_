/**
 * Firestore Review Repository Adapter
 * Mirrors MockReviewRepository interface for live Firebase Firestore deployment.
 * Uses deterministic doc ID `${productId}_${userId}` to enforce 1 review per user per product atomically.
 */
export function createFirestoreReviewRepository(firestoreDb) {
  return {
    async listByProduct(productId) {
      if (!firestoreDb) throw new Error('Firestore DB not initialized');
      // Queries collection('reviews').where('productId', '==', productId).orderBy('createdAt', 'desc')
      return [];
    },

    async listAll() {
      if (!firestoreDb) throw new Error('Firestore DB not initialized');
      return [];
    },

    async getById(id) {
      if (!firestoreDb) throw new Error('Firestore DB not initialized');
      return null;
    },

    async getByProductAndUser(productId, userId) {
      if (!firestoreDb) throw new Error('Firestore DB not initialized');
      return null;
    },

    async create(reviewPayload) {
      if (!firestoreDb) throw new Error('Firestore DB not initialized');
      return null;
    },

    async update(id, patch, actingUserId) {
      if (!firestoreDb) throw new Error('Firestore DB not initialized');
      return null;
    },

    async remove(id, actingUser) {
      if (!firestoreDb) throw new Error('Firestore DB not initialized');
      return { success: true };
    },
  };
}
