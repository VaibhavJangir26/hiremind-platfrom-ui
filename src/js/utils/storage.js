import { auth } from './auth.js';

const STORAGE_PREFIX = 'hiremind_sessions_v2';
const ACTIVE_PREFIX = 'hiremind_active_session_v2';

function scopedKey(prefix) {
    const user = auth.getUsername()?.trim() || 'anon';
    return `${prefix}:${user}`;
}

export function getAllSessions() {
    try {
        const raw = localStorage.getItem(scopedKey(STORAGE_PREFIX));
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        console.error('Storage error', e);
        return [];
    }
}

export function saveSession(session) {
    const sessions = getAllSessions();
    const index = sessions.findIndex(s => s.id === session.id);
    if (index >= 0) {
        sessions[index] = { ...sessions[index], ...session, lastActive: Date.now() };
    } else {
        sessions.unshift({ ...session, lastActive: Date.now() });
    }
    localStorage.setItem(scopedKey(STORAGE_PREFIX), JSON.stringify(sessions));
}

export function deleteSession(sessionId) {
    let sessions = getAllSessions();
    sessions = sessions.filter(s => s.id !== sessionId);
    localStorage.setItem(scopedKey(STORAGE_PREFIX), JSON.stringify(sessions));

    const activeKey = scopedKey(ACTIVE_PREFIX);
    if (localStorage.getItem(activeKey) === sessionId) {
        localStorage.removeItem(activeKey);
    }
    return sessions;
}

export function getActiveSessionId() {
    return localStorage.getItem(scopedKey(ACTIVE_PREFIX));
}

export function setActiveSessionId(id) {
    const activeKey = scopedKey(ACTIVE_PREFIX);
    if (id) {
        localStorage.setItem(activeKey, id);
    } else {
        localStorage.removeItem(activeKey);
    }
}
