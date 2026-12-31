/**
 * Client-side authentication state & JWT claim utilities.
 * Syncs with AuthResponseDTO: { message, accessToken, refreshToken, roles }.
 */

const ACCESS_KEY = 'bluewave_access_token';
const REFRESH_KEY = 'bluewave_refresh_token';
const ROLES_KEY = 'bluewave_roles';
const USERNAME_KEY = 'bluewave_username';
const AVATAR_KEY = 'bluewave_avatar_url';

const listeners = new Set();

function decodeJwtPayload(token) {
    try {
        const parts = token.split('.');
        if (parts.length < 2) return null;
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const json = decodeURIComponent(
            atob(base64)
                .split('')
                .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(json);
    } catch {
        return null;
    }
}

export const auth = {
    getAccessToken() {
        return localStorage.getItem(ACCESS_KEY);
    },

    getRefreshToken() {
        return localStorage.getItem(REFRESH_KEY);
    },

    getRoles() {
        try {
            const raw = localStorage.getItem(ROLES_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    },

    getUsername() {
        return localStorage.getItem(USERNAME_KEY) || '';
    },

    getAvatarUrl() {
        return localStorage.getItem(AVATAR_KEY) || '';
    },

    setAvatarUrl(url) {
        const next = url ? String(url).trim() : '';
        const prev = this.getAvatarUrl();
        if (next) {
            localStorage.setItem(AVATAR_KEY, next);
        } else {
            localStorage.removeItem(AVATAR_KEY);
        }
        if (next !== prev) notify();
    },

    isAuthenticated() {
        return Boolean(this.getAccessToken());
    },

    hasRole(roleName) {
        return this.getRoles().includes(roleName);
    },

    isCandidate() {
        return this.hasRole('ROLE_CANDIDATE');
    },

    isRecruiter() {
        return this.hasRole('ROLE_RECRUITER') || this.hasRole('ROLE_ADMIN');
    },

    setSession({ accessToken, refreshToken, roles }) {
        if (accessToken) {
            localStorage.setItem(ACCESS_KEY, accessToken);
            const payload = decodeJwtPayload(accessToken);
            if (payload?.sub) {
                localStorage.setItem(USERNAME_KEY, payload.sub);
            }
        }
        if (refreshToken) {
            localStorage.setItem(REFRESH_KEY, refreshToken);
        }
        if (Array.isArray(roles)) {
            localStorage.setItem(ROLES_KEY, JSON.stringify(roles));
        }
        notify();
    },

    clearSession() {
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(ROLES_KEY);
        localStorage.removeItem(USERNAME_KEY);
        localStorage.removeItem(AVATAR_KEY);
        notify();
    },

    subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
    }
};

function notify() {
    listeners.forEach(fn => {
        try {
            fn(auth);
        } catch (err) {
            console.error('Auth listener error:', err);
        }
    });
}
