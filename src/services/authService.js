/**
 * Authentication & Identity Service
 * Reuses the existing PJ Essence identity layer with deterministic user IDs so ownership
 * and per-user review uniqueness remain stable across login sessions.
 */

const AUTH_STORAGE_KEY = 'pj_essence_auth_user_v1';
const USER_REGISTRY_KEY = 'pj_essence_auth_registry_v1';

function buildDeterministicUserId(email) {
  const normalized = String(email || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `usr_${normalized || 'client'}`;
}

function getUserRegistry() {
  try {
    const raw = localStorage.getItem(USER_REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {}
  return {};
}

function saveUserToRegistry(userRecord) {
  try {
    const registry = getUserRegistry();
    registry[userRecord.email.toLowerCase()] = {
      id: userRecord.id,
      email: userRecord.email,
      name: userRecord.name,
      role: userRecord.role,
    };
    localStorage.setItem(USER_REGISTRY_KEY, JSON.stringify(registry));
  } catch (e) {}
}

export const authService = {
  getCurrentUser() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}

    // Default guest session (unauthenticated)
    return {
      id: 'usr_guest_demo',
      email: 'guest@pjessence.com',
      name: 'Guest Client',
      role: 'CUSTOMER',
      isGuest: true,
    };
  },

  isAuthenticated(user) {
    return Boolean(user && !user.isGuest && user.id && user.token);
  },

  async login(email, password) {
    await new Promise((r) => setTimeout(r, 120));
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (!password || String(password).length < 3) {
      throw new Error('Please enter your passphrase.');
    }

    // Admin credential check
    if (normalizedEmail === 'admin@pjessence.com' || normalizedEmail.startsWith('admin@')) {
      const adminUser = {
        id: 'usr_admin_master',
        email: normalizedEmail,
        name: 'Master Parfumeur Admin',
        role: 'ADMIN',
        token: `session_${buildDeterministicUserId(normalizedEmail)}`,
        isGuest: false,
      };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(adminUser));
      return adminUser;
    }

    // Standard customer user (reuse persisted name & ID if previously registered)
    const registry = getUserRegistry();
    const existing = registry[normalizedEmail];
    const derivedName = normalizedEmail
      .split('@')[0]
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .replace(/\b\w/g, (l) => l.toUpperCase());

    const customerUser = {
      id: existing?.id || buildDeterministicUserId(normalizedEmail),
      email: normalizedEmail,
      name: existing?.name || derivedName || 'PJ Essence Member',
      role: existing?.role || 'CUSTOMER',
      token: `session_${buildDeterministicUserId(normalizedEmail)}`,
      isGuest: false,
    };

    saveUserToRegistry(customerUser);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(customerUser));
    return customerUser;
  },

  async signup(name, email, password) {
    await new Promise((r) => setTimeout(r, 120));
    const cleanName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!cleanName) {
      throw new Error('Please provide your name.');
    }
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('Please provide a valid email address.');
    }
    if (!password || String(password).length < 3) {
      throw new Error('Passphrase must be at least 3 characters.');
    }

    const userId = buildDeterministicUserId(normalizedEmail);
    const user = {
      id: userId,
      email: normalizedEmail,
      name: cleanName,
      role: 'CUSTOMER',
      token: `session_${userId}`,
      isGuest: false,
    };

    saveUserToRegistry(user);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    return user;
  },

  async logout() {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return true;
  },

  isAdmin(user) {
    return Boolean(user && !user.isGuest && user.role === 'ADMIN');
  },
};
