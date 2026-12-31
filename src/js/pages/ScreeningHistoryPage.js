import { getScreeningHistory, getJobCandidates, updateApplicantStatus } from '../api.js';
import { auth } from '../utils/auth.js';
import { escapeHtml, renderStatusBadge } from '../utils/dom.js';
import { Icons } from '../components/Icons.js';
import { openAuthModal } from '../components/AuthModal.js';
import { renderPageLoaderHtml } from '../components/Loader.js';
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
 * Dedicated Persisted AI ATS Screening History page (#recruiter/job/<jobId>/screening-history).
 * Merges GET /api/v1/screening/job/{jobId} with GET /api/v1/recruiter/job/{jobId}/candidate
 * so recruiters can inspect resumes, contact info, update statuses, and ask AI per candidate.
 */
export async function renderScreeningHistoryPage(container, jobId, { onNavigate }) {
    if (!auth.isAuthenticated() || !auth.isRecruiter()) {
        container.innerHTML = `
            <div class="container-narrow page-shell">
                <div class="card" style="text-align: center; padding: 48px 24px;">
                    <div class="card-icon" style="margin: 0 auto 16px;">${Icons.Shield}</div>
                    <h2 style="font-size: 1.6rem; margin-bottom: 10px;">Recruiter Access Required</h2>
                    <p style="max-width: 480px; margin: 0 auto 24px;">
                        Sign in with a Bluewave recruiter account (ROLE_RECRUITER) to view persisted ATS screening history.
                    </p>
                    <button type="button" class="btn btn-primary" id="sh-signin-btn">Recruiter Sign In</button>
                </div>
            </div>
        `;
        container.querySelector('#sh-signin-btn')?.addEventListener('click', () => {
            openAuthModal({
                initialMode: 'login',
                initialPortal: 'recruiter',
                onSuccess: () => renderScreeningHistoryPage(container, jobId, { onNavigate })
            });
        });
        return;
    }

    container.innerHTML = `
        <div class="container page-shell">
            <div style="margin-bottom: 18px;">
                <button type="button" class="btn btn-ghost btn-sm" id="sh-back-btn">
                    ${Icons.ArrowLeft} Back to Recruiter Hub
                </button>
            </div>
            ${renderPageLoaderHtml('Loading Screening History...', 'Fetching persisted AI ATS evaluations and candidate details')}
        </div>
    `;

    container.querySelector('#sh-back-btn')?.addEventListener('click', () => onNavigate('recruiter'));

    try {
        const [historyRes, candidatesRes] = await Promise.all([
            getScreeningHistory(jobId),
            getJobCandidates(jobId, { page: 0, limit: 100 }).catch(() => null)
        ]);

        const data = historyRes?.data;
        if (!data) {
            throw new Error(historyRes?.message || 'No screening history found for this job.');
        }

        const candidateMap = new Map();
        (candidatesRes?.data?.content || []).forEach(item => {
            if (item.applicantId) candidateMap.set(item.applicantId, item);
        });

        const reqs = data.jdRequirements || {};
        const ranked = data.rankedCandidates || [];

        container.innerHTML = `
            <div class="container page-shell">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 18px;">
                    <button type="button" class="btn btn-ghost btn-sm" id="sh-back-btn">
                        ${Icons.ArrowLeft} Back to Recruiter Hub
                    </button>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-secondary btn-xs" id="sh-applicants-btn">
                            ${Icons.Users} View Applicants
                        </button>
                        <button type="button" class="btn btn-primary btn-xs" id="sh-rescreen-btn">
                            ${Icons.Search} Run / Re-screen ATS
                        </button>
                    </div>
                </div>

                <div class="page-header" style="padding-bottom: 20px; border-bottom: 1px solid var(--border-subtle);">
                    <div>
                        <div class="eyebrow-tag" style="margin-bottom: 10px;">${Icons.Search} Persisted ATS Leaderboard</div>
                        <h1 style="font-size: clamp(1.6rem, 3vw, 2.2rem); margin-bottom: 6px;">${escapeHtml(data.jobTitle || 'ATS Screening History')}</h1>
                        <p style="font-size: 0.9rem;">
                            Pool: ${data.totalCandidatesInPool ?? 0} &mdash; Pre-filtered: ${data.totalCandidatesAfterPreFilter ?? 0} &mdash; Ranked: ${data.totalCandidatesRanked ?? ranked.length}
                        </p>
                    </div>
                    ${reqs.primaryTrack ? `<span class="pill-badge highlight">${escapeHtml(reqs.primaryTrack)}${reqs.minExperienceYears ? ` (${reqs.minExperienceYears}+ yrs)` : ''}</span>` : ''}
                </div>

                ${Array.isArray(reqs.requiredSkills) && reqs.requiredSkills.length > 0 ? `
                    <div style="margin-bottom: 22px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                        <span style="font-size: 0.8rem; font-weight: 600;" class="text-secondary">JD Skills:</span>
                        ${reqs.requiredSkills.map(s => `<span class="pill-badge">${escapeHtml(s)}</span>`).join('')}
                    </div>
                ` : ''}

                ${ranked.length === 0 ? `
                    <div class="card" style="text-align: center; padding: 48px 24px;">
                        <h3 style="margin-bottom: 8px;">No Screening History Yet</h3>
                        <p style="margin-bottom: 18px;">${escapeHtml(historyRes?.message || 'Run AI ATS Screening on this job to evaluate and rank applicants.')}</p>
                        <button type="button" class="btn btn-primary btn-sm" id="sh-empty-run-btn">${Icons.Search} Run ATS Screening</button>
                    </div>
                ` : `
                    <div style="display: flex; flex-direction: column; gap: 16px;">
                        ${ranked.map(c => {
                            const details = candidateMap.get(c.applicantId) || {};
                            const currentStatus = details.applicationStatus || '';
                            const locked = currentStatus ? isStatusLocked(currentStatus) : false;
                            const locationStr = [details.address?.city, details.address?.state].filter(Boolean).join(', ');

                            return `
                                <article class="card">
                                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; margin-bottom: 12px;">
                                        <div>
                                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                                <span style="font-weight: 700; font-size: 1.05rem;">#${c.rank}</span>
                                                <strong style="font-size: 1.15rem;">${escapeHtml(c.candidateName || details.candidateName || 'Candidate')}</strong>
                                                ${currentStatus ? renderStatusBadge(currentStatus) : ''}
                                            </div>
                                            <div style="font-size: 0.82rem; margin-top: 4px;" class="text-secondary">
                                                Track: ${escapeHtml(c.primaryTrack || 'N/A')} &mdash; Exp: ${c.experienceYears ?? 'N/A'} yrs &mdash; RRF: ${(c.retrievalScore ?? 0).toFixed(3)}
                                            </div>
                                            ${(details.candidateEmail || details.candidateMobile || locationStr) ? `
                                                <div style="font-size: 0.8rem; margin-top: 4px;" class="text-secondary">
                                                    ${[details.candidateEmail, details.candidateMobile, locationStr].filter(Boolean).map(escapeHtml).join(' &bull; ')}
                                                </div>
                                            ` : ''}
                                        </div>

                                        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                            <span class="pill-badge highlight">${c.aiFitScore ?? 0}% Fit</span>
                                            ${details.resumeUrl ? `
                                                <a href="${escapeHtml(details.resumeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-xs">
                                                    ${Icons.ExternalLink} Resume PDF
                                                </a>
                                            ` : ''}
                                            ${c.applicantId ? `
                                                <button type="button" class="btn btn-secondary btn-xs" data-sh-ask-ai="${escapeHtml(c.applicantId)}" data-sh-cand-name="${escapeHtml(c.candidateName || 'Candidate')}">
                                                    ${Icons.Chat} Ask AI
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>

                                    ${c.keySkills ? `<p style="font-size: 0.84rem; margin-bottom: 8px;"><strong>Skills:</strong> ${escapeHtml(c.keySkills)}</p>` : ''}
                                    <p style="font-size: 0.92rem; margin-bottom: 14px; color: var(--text-primary);">${escapeHtml(c.aiSummary || '')}</p>

                                    <div class="two-col" style="gap: 12px; font-size: 0.82rem; margin-bottom: 14px;">
                                        <div class="notice-banner info" style="padding: 10px 12px;">
                                            <div>
                                                <strong>Satisfied (${(c.satisfiedRequirements || []).length}):</strong><br>
                                                ${escapeHtml((c.satisfiedRequirements || []).join(', ') || 'None')}
                                            </div>
                                        </div>
                                        <div class="notice-banner warning" style="padding: 10px 12px;">
                                            <div>
                                                <strong>Gaps (${(c.missingRequirements || []).length}):</strong><br>
                                                ${escapeHtml((c.missingRequirements || []).join(', ') || 'None')}
                                            </div>
                                        </div>
                                    </div>

                                    ${c.applicantId && currentStatus ? `
                                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding-top: 12px; border-top: 1px solid var(--border-subtle);">
                                            <span style="font-size: 0.8rem; font-weight: 600;" class="text-secondary">Update Application Stage</span>
                                            ${locked ? `<span class="text-muted" style="font-size: 0.78rem;">Locked state (${escapeHtml(currentStatus)})</span>` : `
                                                <select class="select-field" style="width: auto; min-width: 160px; min-height: 36px; padding: 6px 34px 6px 12px; font-size: 0.82rem;" data-sh-status="${escapeHtml(c.applicantId)}">
                                                    ${RECRUITER_STATUS_OPTIONS.map(s => {
                                                        const disabled = !isOptionAllowed(currentStatus, s);
                                                        return `<option value="${s}" ${currentStatus === s ? 'selected' : ''} ${disabled ? 'disabled' : ''}>${s}</option>`;
                                                    }).join('')}
                                                </select>
                                            `}
                                        </div>
                                    ` : ''}
                                </article>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;

        container.querySelector('#sh-back-btn')?.addEventListener('click', () => onNavigate('recruiter'));
        container.querySelector('#sh-applicants-btn')?.addEventListener('click', () => onNavigate(`recruiter/job/${jobId}/applicants`));

        const goToAtsRunner = () => {
            window.__recruiterPreselect = { tab: 'ats', job: { id: jobId, title: data.jobTitle } };
            onNavigate('recruiter');
        };
        container.querySelector('#sh-rescreen-btn')?.addEventListener('click', goToAtsRunner);
        container.querySelector('#sh-empty-run-btn')?.addEventListener('click', goToAtsRunner);

        container.querySelectorAll('[data-sh-status]').forEach(sel => {
            sel.addEventListener('change', async () => {
                const applicantId = sel.dataset.shStatus;
                const nextStatus = sel.value;
                sel.disabled = true;
                try {
                    const updateRes = await updateApplicantStatus(applicantId, nextStatus);
                    showToast(updateRes?.message || `Updated status to ${nextStatus}`, 'success');
                    await renderScreeningHistoryPage(container, jobId, { onNavigate });
                } catch (err) {
                    showToast(err.message, 'error');
                    await renderScreeningHistoryPage(container, jobId, { onNavigate });
                }
            });
        });

        container.querySelectorAll('[data-sh-ask-ai]').forEach(btn => {
            btn.addEventListener('click', () => {
                window.__recruiterPreselect = {
                    tab: 'copilot',
                    chatScope: {
                        mode: 'candidate',
                        jobId,
                        applicantId: btn.dataset.shAskAi,
                        label: `${btn.dataset.shCandName} (${data.jobTitle || 'Job'})`
                    }
                };
                onNavigate('recruiter');
            });
        });
    } catch (err) {
        showToast(err.message, 'error');
        container.innerHTML = `
            <div class="container-narrow page-shell">
                <div class="card" style="text-align: center; padding: 44px 24px;">
                    <h2 style="font-size: 1.5rem; margin-bottom: 10px;">Could Not Load Screening History</h2>
                    <p style="margin-bottom: 20px;">${escapeHtml(err.message)}</p>
                    <button type="button" class="btn btn-primary btn-sm" id="sh-error-back">Back to Recruiter Hub</button>
                </div>
            </div>
        `;
        container.querySelector('#sh-error-back')?.addEventListener('click', () => onNavigate('recruiter'));
    }
}
