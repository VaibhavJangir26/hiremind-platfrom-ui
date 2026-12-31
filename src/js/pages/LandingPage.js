import { getAllJobs } from '../api.js';
import { auth } from '../utils/auth.js';
import { escapeHtml } from '../utils/dom.js';
import { SERVICE_OFFERINGS, FLAGSHIP_BUILDS } from '../data/companyData.js';
import { Icons } from '../components/Icons.js';
import { openAuthModal } from '../components/AuthModal.js';
import { openApplyModal } from '../components/ApplyModal.js';
import { renderJobCardHtml } from '../components/JobCard.js';
import { renderSkeletonCardsHtml } from '../components/Loader.js';
import { showToast } from '../components/Toast.js';

export function renderLandingPage(container, { onNavigate }) {
    const isAuthed = auth.isAuthenticated();

    container.innerHTML = `
        <div class="container page-shell">
            <!-- 1. EDITORIAL HERO -->
            <section class="hero-section">
                <div class="hero-grid">
                    <div>
                        <div class="eyebrow-tag">
                            ${Icons.Sparkles}
                            <span>Bluewave Technologies</span>
                        </div>

                        <h1 class="display-title">
                            Production Java, Flutter, and AI software built with clarity.
                        </h1>

                        <p class="lead-copy" style="max-width: 58ch; margin-bottom: 28px;">
                            Bluewave is a service-based engineering studio delivering mission-critical Java backends, cross-platform Flutter apps,
                            full-stack product pods, and grounded RAG AI agents.
                        </p>

                        <div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center;">
                            <button type="button" class="btn btn-primary" id="hero-contact-btn">
                                Start a Project ${Icons.ArrowRight}
                            </button>
                            <button type="button" class="btn btn-secondary" id="hero-services-btn">
                                Explore Services
                            </button>
                            <button type="button" class="btn btn-ghost" id="hero-careers-btn">
                                ${Icons.Briefcase} ${auth.isRecruiter() ? 'Open Recruiter Hub' : 'Careers at Bluewave'}
                            </button>
                        </div>
                    </div>

                    <div class="hero-stack-panel" aria-label="Core engineering disciplines">
                        <div class="hero-stack-header">
                            <span>Core Engineering Stack</span>
                            <span class="pill-badge highlight">Production Ready</span>
                        </div>
                        <div class="hero-stack-row">
                            <span class="hero-stack-icon">${Icons.Java}</span>
                            <div style="min-width: 0;">
                                <strong style="font-size: 1rem;">Java &amp; Spring Boot</strong>
                                <p style="font-size: 0.84rem;">Microservices, PostgreSQL, Redis, Liquibase &amp; RBAC security.</p>
                            </div>
                        </div>
                        <div class="hero-stack-row">
                            <span class="hero-stack-icon">${Icons.Flutter}</span>
                            <div style="min-width: 0;">
                                <strong style="font-size: 1rem;">Flutter Cross-Platform</strong>
                                <p style="font-size: 0.84rem;">Responsive 60fps iOS, Android &amp; Web experiences.</p>
                            </div>
                        </div>
                        <div class="hero-stack-row">
                            <span class="hero-stack-icon highlight">${Icons.AiAgent}</span>
                            <div style="min-width: 0;">
                                <strong style="font-size: 1rem;">AI Agents &amp; Enterprise RAG</strong>
                                <p style="font-size: 0.84rem;">Hybrid pgvector RRF search, ATS scoring &amp; grounded assistants.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- 2. CLEAN CAPABILITIES STRIP (No noisy boxes) -->
            <section class="editorial-section">
                <div class="section-top-row">
                    <div>
                        <h2 style="font-size: 1.5rem;">What we build</h2>
                        <p style="font-size: 0.92rem;">Engage us for backend systems, mobile apps, or unified product delivery.</p>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm" id="overview-all-services">
                        All Services ${Icons.ChevronRight}
                    </button>
                </div>

                <div class="clean-grid-2">
                    ${SERVICE_OFFERINGS.map(srv => `
                        <div class="flat-row-item">
                            <span class="pill-badge" style="margin-bottom: 10px;">${escapeHtml(srv.badge)}</span>
                            <h3 style="font-size: 1.15rem; margin-bottom: 6px;">${escapeHtml(srv.title)}</h3>
                            <p style="font-size: 0.9rem;">${escapeHtml(srv.summary)}</p>
                        </div>
                    `).join('')}
                </div>
            </section>

            <!-- 3. SELECTED WORK PREVIEW -->
            <section class="editorial-section">
                <div class="section-top-row">
                    <div>
                        <h2 style="font-size: 1.5rem;">Selected production builds</h2>
                        <p style="font-size: 0.92rem;">Real systems delivered across banking, venue booking, nutrition AI, and enterprise RAG.</p>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm" id="overview-all-work">
                        View Case Studies ${Icons.ChevronRight}
                    </button>
                </div>

                <div class="clean-grid-2">
                    ${FLAGSHIP_BUILDS.map(b => `
                        <button type="button" class="flat-row-item flat-row-clickable" data-open-work="true">
                            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
                                <strong style="font-size: 1.08rem;">${escapeHtml(b.name)}</strong>
                                <span class="text-muted" style="font-size: 0.78rem;">${escapeHtml(b.category)}</span>
                            </div>
                            <p style="font-size: 0.88rem; margin-bottom: 8px;">${escapeHtml(b.summary)}</p>
                            <span style="font-size: 0.78rem; font-weight: 600;" class="text-secondary">${escapeHtml(b.stack)}</span>
                        </button>
                    `).join('')}
                </div>
            </section>

            <!-- 4. OPEN ROLES AT BLUEWAVE -->
            <section class="editorial-section" style="border-bottom: none; padding-bottom: 0;">
                <div class="section-top-row">
                    <div>
                        <h2 style="font-size: 1.5rem;">Open roles at Bluewave</h2>
                        <p style="font-size: 0.92rem;">Apply to multiple Java and Flutter engineering positions and track progress in real time.</p>
                    </div>
                    ${isAuthed ? `
                        <button type="button" class="btn btn-secondary btn-sm" id="landing-refresh-jobs-btn">
                            ${Icons.Refresh} Refresh
                        </button>
                    ` : ''}
                </div>

                <div id="landing-jobs-container">
                    ${isAuthed ? renderSkeletonCardsHtml(3) : renderGuestCareersPrompt()}
                </div>
            </section>
        </div>
    `;

    container.querySelector('#hero-contact-btn')?.addEventListener('click', () => onNavigate('contact'));
    container.querySelector('#hero-services-btn')?.addEventListener('click', () => onNavigate('services'));
    container.querySelector('#overview-all-services')?.addEventListener('click', () => onNavigate('services'));
    container.querySelector('#overview-all-work')?.addEventListener('click', () => onNavigate('work'));
    container.querySelectorAll('[data-open-work]').forEach(el => {
        el.addEventListener('click', () => onNavigate('work'));
    });

    container.querySelector('#hero-careers-btn')?.addEventListener('click', () => {
        onNavigate(auth.isRecruiter() ? 'recruiter' : 'candidate');
    });

    if (isAuthed) {
        loadLandingJobs(container, onNavigate);
        container.querySelector('#landing-refresh-jobs-btn')?.addEventListener('click', () => {
            const slot = container.querySelector('#landing-jobs-container');
            if (slot) slot.innerHTML = renderSkeletonCardsHtml(3);
            loadLandingJobs(container, onNavigate);
        });
    } else {
        container.querySelector('#guest-signup-btn')?.addEventListener('click', () => {
            openAuthModal({
                initialMode: 'signup',
                initialPortal: 'candidate',
                onSuccess: () => onNavigate('candidate')
            });
        });
        container.querySelector('#guest-signin-btn')?.addEventListener('click', () => {
            openAuthModal({
                initialMode: 'login',
                initialPortal: 'candidate',
                onSuccess: () => onNavigate(auth.isRecruiter() ? 'recruiter' : 'candidate')
            });
        });
    }
}

function renderGuestCareersPrompt() {
    return `
        <div class="cta-strip" style="margin-top: 0;">
            <div>
                <h3 style="font-size: 1.2rem; margin-bottom: 4px;">Sign in to browse live engineering openings</h3>
                <p style="font-size: 0.9rem;">Create a verified candidate account in under a minute to view active roles and apply directly.</p>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button type="button" class="btn btn-primary btn-sm" id="guest-signup-btn">Create Candidate Account</button>
                <button type="button" class="btn btn-secondary btn-sm" id="guest-signin-btn">Sign In</button>
            </div>
        </div>
    `;
}

async function loadLandingJobs(container, onNavigate) {
    const slot = container.querySelector('#landing-jobs-container');
    if (!slot) return;

    try {
        const res = await getAllJobs({ status: 'ACTIVE', page: 0, limit: 6 });
        const jobs = res?.data?.content || [];

        if (jobs.length === 0) {
            slot.innerHTML = `
                <div class="card" style="text-align: center; padding: 36px;">
                    <h3 style="margin-bottom: 6px;">No Active Openings Posted Yet</h3>
                    <p>Check back soon for new engineering roles.</p>
                </div>
            `;
            return;
        }

        slot.innerHTML = `<div class="jobs-grid">${jobs.map(job => renderJobCardHtml(job, {
            compact: true,
            actionsHtml: auth.isRecruiter()
                ? `<button type="button" class="btn btn-primary btn-xs" data-view-applicants="${escapeHtml(job.id)}">${Icons.Users} Applicants</button>`
                : `<button type="button" class="btn btn-primary btn-xs" data-apply-job="${escapeHtml(job.id)}">Apply Now ${Icons.ArrowRight}</button>`
        })).join('')}</div>`;

        slot.querySelectorAll('[data-view-job-detail]').forEach(btn => {
            btn.addEventListener('click', () => onNavigate(`job/${btn.dataset.viewJobDetail}`));
        });

        slot.querySelectorAll('[data-view-applicants]').forEach(btn => {
            btn.addEventListener('click', () => onNavigate(`recruiter/job/${btn.dataset.viewApplicants}/applicants`));
        });

        slot.querySelectorAll('[data-apply-job]').forEach(btn => {
            btn.addEventListener('click', () => {
                const job = jobs.find(j => j.id === btn.dataset.applyJob);
                if (!job) return;
                openApplyModal(job, {
                    onSubmitted: () => onNavigate('candidate')
                });
            });
        });
    } catch (err) {
        showToast(err.message, 'error');
        slot.innerHTML = `<div class="notice-banner warning">${escapeHtml(err.message)}</div>`;
    }
}
