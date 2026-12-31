import { getJobById, getMyApplications } from '../api.js';
import { auth } from '../utils/auth.js';
import { escapeHtml, formatDate, renderStatusBadge } from '../utils/dom.js';
import { renderStructuredJobDescriptionHtml } from '../utils/jobDescription.js';
import { Icons } from '../components/Icons.js';
import { openAuthModal } from '../components/AuthModal.js';
import { openApplyModal } from '../components/ApplyModal.js';
import { renderPageLoaderHtml } from '../components/Loader.js';
import { showToast } from '../components/Toast.js';

/**
 * Dedicated Job Detail Page (#job/<jobId>).
 * Fetches GET /api/v1/recruiter/job/{id} and renders structured JSON/text requirements cleanly.
 */
export async function renderJobDetailPage(container, jobId, { onNavigate }) {
    if (!jobId) {
        onNavigate('landing');
        return;
    }

    if (!auth.isAuthenticated()) {
        container.innerHTML = `
            <div class="container-narrow page-shell">
                <div class="card" style="text-align: center; padding: 48px 24px;">
                    <div class="card-icon" style="margin: 0 auto 16px;">${Icons.Shield}</div>
                    <h2 style="font-size: 1.65rem; margin-bottom: 10px;">Sign In to View Role Details</h2>
                    <p style="max-width: 500px; margin: 0 auto 24px;">
                        Please sign in to inspect full role requirements, responsibilities, and submit your application.
                    </p>
                    <div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-primary" id="job-detail-signin">Sign In</button>
                        <button type="button" class="btn btn-secondary" id="job-detail-back">Back to Home</button>
                    </div>
                </div>
            </div>
        `;
        container.querySelector('#job-detail-signin')?.addEventListener('click', () => {
            openAuthModal({
                initialMode: 'login',
                onSuccess: () => renderJobDetailPage(container, jobId, { onNavigate })
            });
        });
        container.querySelector('#job-detail-back')?.addEventListener('click', () => onNavigate('landing'));
        return;
    }

    const bindBack = () => {
        const fallback = auth.isRecruiter() ? 'recruiter' : (auth.isCandidate() ? 'candidate' : 'landing');
        onNavigate(fallback);
    };

    container.innerHTML = `
        <div class="container-narrow page-shell">
            <div style="margin-bottom: 16px;">
                <button type="button" class="btn btn-ghost btn-sm" id="job-detail-back-top">
                    ${Icons.ArrowLeft} Back
                </button>
            </div>
            ${renderPageLoaderHtml('Loading Job Details...', 'Fetching role specifications from Bluewave')}
        </div>
    `;
    container.querySelector('#job-detail-back-top')?.addEventListener('click', bindBack);

    try {
        const [jobRes, appsRes] = await Promise.all([
            getJobById(jobId),
            auth.isCandidate() ? getMyApplications({ page: 0, limit: 100 }).catch(() => null) : Promise.resolve(null)
        ]);

        const job = jobRes?.data;
        if (!job) {
            throw new Error('Job details not found.');
        }

        const existingApp = (appsRes?.data?.content || []).find(a => a.jobId === job.id);
        const isActive = job.jobStatus === 'ACTIVE';

        let actionHtml = '';
        if (auth.isRecruiter()) {
            actionHtml = `
                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" id="job-detail-manage-btn">
                        ${Icons.Layers} Recruiter Hub
                    </button>
                    <button type="button" class="btn btn-primary btn-sm" id="job-detail-applicants-btn">
                        ${Icons.Users} View Applicants
                    </button>
                </div>
            `;
        } else if (existingApp) {
            actionHtml = `
                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                    ${renderStatusBadge(existingApp.applicationStatus)}
                    <button type="button" class="btn btn-secondary btn-sm" id="job-detail-apps-btn">
                        View My Applications
                    </button>
                </div>
            `;
        } else {
            actionHtml = `
                <button type="button" class="btn btn-primary" id="job-detail-apply-btn" ${!isActive ? 'disabled' : ''}>
                    ${isActive ? `Apply for This Role ${Icons.ArrowRight}` : 'Applications Closed'}
                </button>
            `;
        }

        container.innerHTML = `
            <div class="container-narrow page-shell">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 18px;">
                    <button type="button" class="btn btn-ghost btn-sm" id="job-detail-back-btn">
                        ${Icons.ArrowLeft} Back to Openings
                    </button>
                    <span class="text-secondary" style="font-size: 0.82rem;">Posted ${formatDate(job.createdAt)}</span>
                </div>

                <article class="card" style="margin-bottom: 24px;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; flex-wrap: wrap; margin-bottom: 14px;">
                        <div>
                            <span class="pill-badge" style="margin-bottom: 10px;">${escapeHtml(job.department || 'Engineering')}</span>
                            <h1 style="font-size: clamp(1.6rem, 3.2vw, 2.2rem);">${escapeHtml(job.title)}</h1>
                        </div>
                        ${renderStatusBadge(job.jobStatus)}
                    </div>

                    <div style="display: flex; flex-wrap: wrap; gap: 18px; font-size: 0.88rem; padding-bottom: 18px; border-bottom: 1px solid var(--border-subtle);" class="text-secondary">
                        <span style="display: inline-flex; align-items: center; gap: 6px;">
                            ${Icons.MapPin} <strong>Location:</strong> ${escapeHtml(job.location || 'Remote')}
                        </span>
                        <span style="display: inline-flex; align-items: center; gap: 6px;">
                            ${Icons.Calendar} <strong>Apply by:</strong> ${formatDate(job.dueDate)}
                        </span>
                    </div>

                    <div style="margin-top: 22px;">
                        ${renderStructuredJobDescriptionHtml(job.description)}
                    </div>

                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 28px; padding-top: 18px; border-top: 1px solid var(--border-subtle);">
                        <span class="text-secondary" style="font-size: 0.84rem;">Bluewave Technologies &mdash; ${escapeHtml(job.department || 'Engineering')}</span>
                        ${actionHtml}
                    </div>
                </article>
            </div>
        `;

        container.querySelector('#job-detail-back-btn')?.addEventListener('click', bindBack);
        container.querySelector('#job-detail-manage-btn')?.addEventListener('click', () => onNavigate('recruiter'));
        container.querySelector('#job-detail-applicants-btn')?.addEventListener('click', () => onNavigate(`recruiter/job/${job.id}/applicants`));
        container.querySelector('#job-detail-apps-btn')?.addEventListener('click', () => onNavigate('candidate'));
        container.querySelector('#job-detail-apply-btn')?.addEventListener('click', () => {
            openApplyModal(job, {
                onSubmitted: () => renderJobDetailPage(container, jobId, { onNavigate })
            });
        });
    } catch (err) {
        showToast(err.message, 'error');
        container.innerHTML = `
            <div class="container-narrow page-shell">
                <div class="card" style="text-align: center; padding: 44px 24px;">
                    <h2 style="font-size: 1.5rem; margin-bottom: 10px;">Unable to Load Job</h2>
                    <p style="margin-bottom: 20px;">${escapeHtml(err.message)}</p>
                    <button type="button" class="btn btn-primary btn-sm" id="job-detail-error-back">Go Back</button>
                </div>
            </div>
        `;
        container.querySelector('#job-detail-error-back')?.addEventListener('click', bindBack);
    }
}

