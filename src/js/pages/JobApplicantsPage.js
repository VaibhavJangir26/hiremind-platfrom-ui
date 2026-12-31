import { getJobById, getJobCandidates, updateApplicantStatus } from '../api.js';
import { auth } from '../utils/auth.js';
import { escapeHtml, formatDate, formatDateTime, renderStatusBadge, renderPagination } from '../utils/dom.js';
import { Icons } from '../components/Icons.js';
import { openAuthModal } from '../components/AuthModal.js';
import { renderPageLoaderHtml, renderTableLoaderHtml } from '../components/Loader.js';
import { showToast } from '../components/Toast.js';

const RECRUITER_STATUS_OPTIONS = ['APPLIED', 'IN_REVIEW', 'SHORTLISTED', 'REJECTED'];

function isStatusLocked(currentStatus) {
    return currentStatus === 'WITHDRAWN' || currentStatus === 'REJECTED';
}

function isOptionAllowed(currentStatus, targetStatus) {
    if (isStatusLocked(currentStatus)) return false;
    if (currentStatus === 'SHORTLISTED' && targetStatus === 'APPLIED') return false;
    return true;
}

/**
 * Dedicated full-screen Applicants Pipeline page (#recruiter/job/<jobId>/applicants).
 */
export async function renderJobApplicantsPage(container, jobId, { onNavigate }) {
    if (!auth.isAuthenticated() || !auth.isRecruiter()) {
        container.innerHTML = `
            <div class="container-narrow page-shell">
                <div class="card" style="text-align: center; padding: 48px 24px;">
                    <div class="card-icon" style="margin: 0 auto 16px;">${Icons.Shield}</div>
                    <h2 style="font-size: 1.6rem; margin-bottom: 10px;">Recruiter Access Required</h2>
                    <p style="max-width: 480px; margin: 0 auto 24px;">
                        Sign in with a Bluewave recruiter account (ROLE_RECRUITER) to review applicants and update statuses.
                    </p>
                    <button type="button" class="btn btn-primary" id="app-page-signin">Recruiter Sign In</button>
                </div>
            </div>
        `;
        container.querySelector('#app-page-signin')?.addEventListener('click', () => {
            openAuthModal({
                initialMode: 'login',
                initialPortal: 'recruiter',
                onSuccess: () => renderJobApplicantsPage(container, jobId, { onNavigate })
            });
        });
        return;
    }

    const state = {
        statusFilter: '',
        sortBy: 'appliedAt',
        page: 0,
        job: null
    };

    container.innerHTML = `
        <div class="container page-shell">
            <div style="margin-bottom: 18px;">
                <button type="button" class="btn btn-ghost btn-sm" id="apps-back-btn">
                    ${Icons.ArrowLeft} Back to Recruiter Hub
                </button>
            </div>
            ${renderPageLoaderHtml('Loading Applicants...', 'Fetching candidate pipeline for this role')}
        </div>
    `;

    container.querySelector('#apps-back-btn')?.addEventListener('click', () => onNavigate('recruiter'));

    try {
        const jobRes = await getJobById(jobId);
        state.job = jobRes?.data;
        if (!state.job) throw new Error('Job not found.');
    } catch (err) {
        showToast(err.message, 'error');
        container.innerHTML = `
            <div class="container-narrow page-shell">
                <div class="card" style="text-align: center; padding: 44px 24px;">
                    <h2 style="font-size: 1.5rem; margin-bottom: 10px;">Could Not Load Job Applicants</h2>
                    <p style="margin-bottom: 20px;">${escapeHtml(err.message)}</p>
                    <button type="button" class="btn btn-primary btn-sm" id="apps-error-back">Back to Recruiter Hub</button>
                </div>
            </div>
        `;
        container.querySelector('#apps-error-back')?.addEventListener('click', () => onNavigate('recruiter'));
        return;
    }

    const job = state.job;

    container.innerHTML = `
        <div class="container page-shell">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 18px;">
                <button type="button" class="btn btn-ghost btn-sm" id="apps-back-btn">
                    ${Icons.ArrowLeft} Back to Recruiter Hub
                </button>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-secondary btn-xs" id="apps-view-job-btn">
                        ${Icons.FileText} Job Spec
                    </button>
                    <button type="button" class="btn btn-secondary btn-xs" id="apps-screen-job-btn">
                        ${Icons.Search} AI Screen
                    </button>
                    <button type="button" class="btn btn-secondary btn-xs" id="apps-history-job-btn">
                        ${Icons.FileText} Screening History
                    </button>
                    <button type="button" class="btn btn-primary btn-xs" id="apps-chat-job-btn">
                        ${Icons.Chat} Ask AI About Job
                    </button>
                </div>
            </div>

            <div class="page-header" style="padding-bottom: 20px; border-bottom: 1px solid var(--border-subtle);">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px;">
                        <span class="pill-badge">${escapeHtml(job.department || 'Engineering')}</span>
                        ${renderStatusBadge(job.jobStatus)}
                    </div>
                    <h1 style="font-size: clamp(1.6rem, 3vw, 2.2rem); margin-bottom: 6px;">Applicants: ${escapeHtml(job.title)}</h1>
                    <p style="font-size: 0.9rem;">
                        ${escapeHtml(job.location || 'Remote')} &mdash; Deadline ${formatDate(job.dueDate)}
                    </p>
                </div>

                <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end;">
                    <div class="form-group" style="min-width: 150px;">
                        <label class="form-label" for="pipe-status-filter">Stage</label>
                        <select id="pipe-status-filter" class="select-field" style="padding: 9px 12px; font-size: 0.85rem;">
                            <option value="">All Stages</option>
                            <option value="APPLIED">APPLIED</option>
                            <option value="IN_REVIEW">IN REVIEW</option>
                            <option value="SHORTLISTED">SHORTLISTED</option>
                            <option value="REJECTED">REJECTED</option>
                            <option value="WITHDRAWN">WITHDRAWN</option>
                        </select>
                    </div>
                    <div class="form-group" style="min-width: 175px;">
                        <label class="form-label" for="pipe-sort-by">Sort Order</label>
                        <select id="pipe-sort-by" class="select-field" style="padding: 9px 12px; font-size: 0.85rem;">
                            <option value="appliedAt">Newest Applied</option>
                            <option value="aiFitScore">Highest AI Fit Score</option>
                        </select>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" id="pipe-refresh-btn">
                        ${Icons.Refresh} Refresh
                    </button>
                </div>
            </div>

            <div id="pipe-table-slot">${renderTableLoaderHtml(5)}</div>
        </div>
    `;

    container.querySelector('#apps-back-btn')?.addEventListener('click', () => onNavigate('recruiter'));
    container.querySelector('#apps-view-job-btn')?.addEventListener('click', () => onNavigate(`job/${job.id}`));
    container.querySelector('#apps-screen-job-btn')?.addEventListener('click', () => {
        window.__recruiterPreselect = { tab: 'ats', job };
        onNavigate('recruiter');
    });
    container.querySelector('#apps-history-job-btn')?.addEventListener('click', () => {
        onNavigate(`recruiter/job/${job.id}/screening-history`);
    });
    container.querySelector('#apps-chat-job-btn')?.addEventListener('click', () => {
        window.__recruiterPreselect = {
            tab: 'copilot',
            chatScope: { mode: 'job', jobId: job.id, applicantId: '', label: `Job: ${job.title}` }
        };
        onNavigate('recruiter');
    });

    container.querySelector('#pipe-status-filter')?.addEventListener('change', (e) => {
        state.statusFilter = e.target.value;
        state.page = 0;
        loadApplicants();
    });
    container.querySelector('#pipe-sort-by')?.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        state.page = 0;
        loadApplicants();
    });
    container.querySelector('#pipe-refresh-btn')?.addEventListener('click', loadApplicants);

    async function loadApplicants() {
        const slot = container.querySelector('#pipe-table-slot');
        if (!slot) return;
        slot.innerHTML = renderTableLoaderHtml(5);

        try {
            const res = await getJobCandidates(job.id, {
                status: state.statusFilter,
                sortBy: state.sortBy,
                page: state.page,
                limit: 20
            });
            const pageData = res?.data;
            const candidates = pageData?.content || [];

            if (candidates.length === 0) {
                slot.innerHTML = `
                    <div class="card" style="text-align: center; padding: 48px 24px;">
                        <h3 style="margin-bottom: 6px;">No Applicants Found</h3>
                        <p>No candidates match the selected stage filter for this opening yet.</p>
                    </div>
                `;
                return;
            }

            slot.innerHTML = `
                <div class="table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Candidate</th>
                                <th>Contact &amp; Location</th>
                                <th>Applied &amp; Resume</th>
                                <th>Stage</th>
                                <th>AI Screening &amp; Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${candidates.map(c => {
                                const locked = isStatusLocked(c.applicationStatus);
                                return `
                                    <tr>
                                        <td>
                                            <strong>${escapeHtml(c.candidateName || 'Candidate')}</strong><br>
                                            <span style="font-size: 0.78rem;" class="text-secondary">${escapeHtml(c.gender || '')}</span>
                                            ${c.coverLetter ? `<div style="font-size: 0.78rem; margin-top: 6px; max-width: 240px;" class="text-muted">"${escapeHtml(c.coverLetter)}"</div>` : ''}
                                        </td>
                                        <td style="font-size: 0.84rem;">
                                            ${escapeHtml(c.candidateEmail || '—')}<br>
                                            ${escapeHtml(c.candidateMobile || '—')}<br>
                                            ${c.primaryTrack && c.primaryTrack !== 'UNCLASSIFIED'
                                                ? `<span class="pill-badge" style="margin-top: 4px;">${escapeHtml(c.primaryTrack)}${c.experienceYears > 0 ? ` (${c.experienceYears}y)` : ''}</span>`
                                                : ''}
                                            <div class="text-secondary" style="font-size: 0.78rem;">${escapeHtml([c.address?.city, c.address?.state].filter(Boolean).join(', '))}</div>
                                        </td>
                                        <td>
                                            <div style="font-size: 0.8rem; margin-bottom: 8px;">${formatDateTime(c.appliedAt)}</div>
                                            ${c.resumeUrl
                                                ? `<a href="${escapeHtml(c.resumeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-xs">${Icons.ExternalLink} Resume PDF</a>`
                                                : '<span class="text-muted">No PDF</span>'}
                                        </td>
                                        <td>
                                            <div style="margin-bottom: 8px;">${renderStatusBadge(c.applicationStatus)}</div>
                                            ${locked ? `<span class="text-muted" style="font-size: 0.74rem;">Locked state</span>` : `
                                                <select class="select-field" style="padding: 6px 10px; font-size: 0.8rem; min-width: 136px;" data-applicant-status="${escapeHtml(c.applicantId)}">
                                                    ${RECRUITER_STATUS_OPTIONS.map(s => {
                                                        const disabled = !isOptionAllowed(c.applicationStatus, s);
                                                        return `<option value="${s}" ${c.applicationStatus === s ? 'selected' : ''} ${disabled ? 'disabled' : ''}>${s}</option>`;
                                                    }).join('')}
                                                </select>
                                            `}
                                        </td>
                                        <td>
                                            ${c.aiFitScore != null && c.aiFitScore > 0
                                                ? `<div style="margin-bottom: 4px;"><span class="pill-badge highlight">${c.aiFitScore}% Fit</span></div>`
                                                : ''}
                                            ${c.aiSummary ? `<div style="font-size: 0.78rem; max-width: 240px; margin-bottom: 8px;" class="text-secondary">${escapeHtml(c.aiSummary)}</div>` : ''}
                                            <button type="button" class="btn btn-secondary btn-xs" data-ask-candidate="${escapeHtml(c.applicantId)}" data-cand-name="${escapeHtml(c.candidateName || 'Candidate')}">
                                                ${Icons.Chat} Ask AI
                                            </button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
                ${renderPagination(pageData, 'pipe-cands')}
            `;

            slot.querySelectorAll('[data-applicant-status]').forEach(sel => {
                sel.addEventListener('change', async () => {
                    const applicantId = sel.dataset.applicantStatus;
                    const nextStatus = sel.value;
                    sel.disabled = true;
                    try {
                        const res = await updateApplicantStatus(applicantId, nextStatus);
                        showToast(res?.message || `Updated status to ${nextStatus}`, 'success');
                        await loadApplicants();
                    } catch (err) {
                        showToast(err.message, 'error');
                        await loadApplicants();
                    }
                });
            });

            slot.querySelectorAll('[data-ask-candidate]').forEach(btn => {
                btn.addEventListener('click', () => {
                    window.__recruiterPreselect = {
                        tab: 'copilot',
                        chatScope: {
                            mode: 'candidate',
                            jobId: job.id,
                            applicantId: btn.dataset.askCandidate,
                            label: `${btn.dataset.candName} (${job.title})`
                        }
                    };
                    onNavigate('recruiter');
                });
            });

            slot.querySelectorAll('[data-page-action="pipe-cands"]').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.page = Number(btn.dataset.page);
                    loadApplicants();
                });
            });
        } catch (err) {
            showToast(err.message, 'error');
            slot.innerHTML = `<div class="notice-banner warning">${escapeHtml(err.message)}</div>`;
        }
    }

    await loadApplicants();
}
