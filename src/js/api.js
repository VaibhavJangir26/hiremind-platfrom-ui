import { auth } from './utils/auth.js';

export function getApiBase() {
    return localStorage.getItem('hiremind_api_base') || 'http://localhost:8100/api/v1';
}

export class ApiError extends Error {
    constructor(message, status, fieldErrors = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

let refreshInFlight = null;

async function refreshAccessToken() {
    if (refreshInFlight) return refreshInFlight;

    const refreshToken = auth.getRefreshToken();
    if (!refreshToken) {
        auth.clearSession();
        return null;
    }

    refreshInFlight = (async () => {
        try {
            const res = await fetch(`${getApiBase()}/auth/refresh`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ refreshToken })
            });
            if (!res.ok) {
                auth.clearSession();
                return null;
            }
            const data = await res.json();
            auth.setSession(data);
            return data.accessToken;
        } catch {
            auth.clearSession();
            return null;
        } finally {
            refreshInFlight = null;
        }
    })();

    return refreshInFlight;
}

function buildErrorMessage(payload, status) {
    if (payload && typeof payload === 'object') {
        if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) {
            const details = Object.entries(payload.data)
                .map(([field, msg]) => `${field}: ${msg}`)
                .join(' | ');
            if (details) return details;
        }
        if (payload.message) return payload.message;
        if (payload.error) return payload.error;
    }
    return `Request failed with HTTP ${status}`;
}

/**
 * Centralized HTTP request wrapper with Bearer injection, single-flight refresh, and CommonApiResponse parsing.
 */
async function apiRequest(path, { method = 'GET', body = null, isFormData = false, requireAuth = true, retryOn401 = true } = {}) {
    const headers = { 'Accept': 'application/json' };
    if (!isFormData && body !== null) {
        headers['Content-Type'] = 'application/json';
    }

    const token = auth.getAccessToken();
    if (requireAuth && token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${getApiBase()}${path}`, {
        method,
        headers,
        body: body === null ? undefined : (isFormData ? body : JSON.stringify(body))
    });

    if (response.status === 401 && requireAuth && retryOn401 && auth.getRefreshToken()) {
        const nextToken = await refreshAccessToken();
        if (nextToken) {
            return apiRequest(path, { method, body, isFormData, requireAuth, retryOn401: false });
        }
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        const fieldErrors = payload?.data && typeof payload.data === 'object' ? payload.data : null;
        throw new ApiError(buildErrorMessage(payload, response.status), response.status, fieldErrors);
    }
    return payload;
}

function toQuery(params) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== '') {
            qs.append(k, String(v));
        }
    });
    const str = qs.toString();
    return str ? `?${str}` : '';
}

// ---------------------------------------------------------------------------
// 1. Authentication APIs (/api/v1/auth)
// ---------------------------------------------------------------------------
export function checkAvailability({ email, username }) {
    return apiRequest(`/auth/check-available${toQuery({ email, username })}`, { requireAuth: false });
}

export function signup(dto) {
    return apiRequest('/auth/signup', { method: 'POST', body: dto, requireAuth: false });
}

export async function verifyOtp(dto) {
    const data = await apiRequest('/auth/verify', { method: 'POST', body: dto, requireAuth: false });
    auth.setSession(data);
    return data;
}

export function recruiterSignup(dto) {
    return apiRequest('/auth/recruiter/signup', { method: 'POST', body: dto, requireAuth: false });
}

export async function recruiterVerifyOtp(dto) {
    const data = await apiRequest('/auth/recruiter/verify', { method: 'POST', body: dto, requireAuth: false });
    auth.setSession(data);
    return data;
}

export async function login(dto) {
    const data = await apiRequest('/auth/login', { method: 'POST', body: dto, requireAuth: false });
    auth.setSession(data);
    return data;
}

export async function logout() {
    const refreshToken = auth.getRefreshToken();
    try {
        if (refreshToken) {
            await apiRequest('/auth/logout', { method: 'POST', body: { refreshToken }, requireAuth: false, retryOn401: false });
        }
    } finally {
        auth.clearSession();
    }
}

export function forgotPassword(email) {
    return apiRequest('/auth/password/forgot', { method: 'POST', body: { email }, requireAuth: false });
}

export function resetPassword(dto) {
    return apiRequest('/auth/password/reset', { method: 'POST', body: dto, requireAuth: false });
}

export function changePassword(dto) {
    return apiRequest('/auth/password/change', { method: 'POST', body: dto });
}

// ---------------------------------------------------------------------------
// 2. User Profile APIs (/api/v1/profile)
// ---------------------------------------------------------------------------
export function getMyProfile() {
    return apiRequest('/profile/me');
}

export function updateMyProfile(profileDto, avatarFile = null) {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(profileDto)], { type: 'application/json' }));
    if (avatarFile) {
        formData.append('avatar', avatarFile);
    }
    return apiRequest('/profile/me', { method: 'PATCH', body: formData, isFormData: true });
}

// ---------------------------------------------------------------------------
// 3. Jobs & Recruiter Pipeline APIs (/api/v1/recruiter/job)
// ---------------------------------------------------------------------------
export function getAllJobs({ status = '', page = 0, limit = 20 } = {}) {
    return apiRequest(`/recruiter/job${toQuery({ status, page, limit })}`);
}

export function getJobById(id) {
    return apiRequest(`/recruiter/job/${encodeURIComponent(id)}`);
}

export function createJob(dto) {
    return apiRequest('/recruiter/job', { method: 'POST', body: dto });
}

export function updateJob(id, dto) {
    return apiRequest(`/recruiter/job/${encodeURIComponent(id)}`, { method: 'PATCH', body: dto });
}

export function getJobCandidates(jobId, { status = '', sortBy = 'appliedAt', page = 0, limit = 20 } = {}) {
    return apiRequest(`/recruiter/job/${encodeURIComponent(jobId)}/candidate${toQuery({ status, sortBy, page, limit })}`);
}

export function updateApplicantStatus(applicantId, applicationStatus) {
    return apiRequest(`/recruiter/job/${encodeURIComponent(applicantId)}/status`, {
        method: 'PATCH',
        body: { applicationStatus }
    });
}

// ---------------------------------------------------------------------------
// 4. Candidate Application APIs (/api/v1/applicant/job)
// ---------------------------------------------------------------------------
export function applyToJob({ jobId, coverLetter = '', resumeFile }) {
    const formData = new FormData();
    formData.append('jobId', jobId);
    if (coverLetter && coverLetter.trim()) {
        formData.append('coverLetter', coverLetter.trim());
    }
    formData.append('resume', resumeFile);
    return apiRequest('/applicant/job/apply', {
        method: 'POST',
        body: formData,
        isFormData: true
    });
}

export function getMyApplications({ status = '', date = '', page = 0, limit = 20 } = {}) {
    return apiRequest(`/applicant/job${toQuery({ status, date, page, limit })}`);
}

export function withdrawApplication(applicantId) {
    return apiRequest(`/applicant/job/${encodeURIComponent(applicantId)}/withdraw`, {
        method: 'PATCH'
    });
}

// ---------------------------------------------------------------------------
// 5. AI ATS Screening & Recruiter RAG Assistant (/api/v1/screening, /assistant)
// ---------------------------------------------------------------------------
export function runAtsScreening({ jobId, topN = 20, rescreenAll = false }) {
    return apiRequest('/screening', {
        method: 'POST',
        body: { jobId, topN, rescreenAll }
    });
}

export function getScreeningHistory(jobId) {
    return apiRequest(`/screening/job/${encodeURIComponent(jobId)}`);
}

export function assistantChat({ question, conversationId, jobId = null, applicantId = null }, topK = 3) {
    return apiRequest(`/assistant/chat${toQuery({ topK })}`, {
        method: 'POST',
        body: { question, conversationId, jobId, applicantId }
    });
}

export function getChatHistory(conversationId, { jobId = '', applicantId = '' } = {}) {
    return apiRequest(`/assistant/history/${encodeURIComponent(conversationId)}${toQuery({ jobId, applicantId })}`);
}
