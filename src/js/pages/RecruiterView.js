import {
    getAllJobs,
    createJob,
    updateJob,
    getJobCandidates,
    runAtsScreening,
    assistantChat,
    getChatHistory
} from '../api.js';
import { auth } from '../utils/auth.js';
import { escapeHtml, renderPagination } from '../utils/dom.js';
import { getAllSessions, saveSession, deleteSession, getActiveSessionId, setActiveSessionId } from '../utils/storage.js';
import { Icons } from '../components/Icons.js';
import { openAuthModal } from '../components/AuthModal.js';
import { openModal, closeModal } from '../components/Modal.js';
import { renderJobCardHtml } from '../components/JobCard.js';
import { renderSkeletonCardsHtml } from '../components/Loader.js';
import { showToast } from '../components/Toast.js';

export function renderRecruiterView(container, { onNavigate, initialTab = 'jobs', onTabSync } = {}) {
    if (!auth.isAuthenticated() || !auth.isRecruiter()) {
        const isAuthed = auth.isAuthenticated();
        container.innerHTML = `
            <div class="container-narrow page-shell">
                <div class="card" style="text-align: center; padding: 48px 24px;">
                    <div class="card-icon" style="margin: 0 auto 16px;">${Icons.Shield}</div>
                    <h2 style="font-size: 1.65rem; margin-bottom: 10px;">
                        ${isAuthed ? 'Recruiter Access Restricted' : 'Bluewave Recruiter Sign In'}
                    </h2>
                    <p style="max-width: 520px; margin: 0 auto 24px;">
                        ${isAuthed
                            ? 'Your account does not carry ROLE_RECRUITER. Sign in with a Bluewave recruiter account to post jobs, review applicants, and run AI ATS screening.'
                            : 'Sign in or register as a Bluewave recruiter (ROLE_RECRUITER) to post Java & Flutter jobs, review applicants, and run Gemini ATS screening.'}
                    </p>
                    <div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-primary" id="rec-gate-signin">Recruiter Sign In</button>
                        ${!isAuthed ? `<button type="button" class="btn btn-secondary" id="rec-gate-signup">Create Recruiter Account</button>` : ''}
                    </div>
                </div>
            </div>
        `;
        container.querySelector('#rec-gate-signin')?.addEventListener('click', () => {
            openAuthModal({ initialMode: 'login', initialPortal: 'recruiter', onSuccess: () => renderRecruiterView(container, { onNavigate }) });
        });
        container.querySelector('#rec-gate-signup')?.addEventListener('click', () => {
            openAuthModal({ initialMode: 'signup', initialPortal: 'recruiter', onSuccess: () => renderRecruiterView(container, { onNavigate }) });
        });
        return;
    }

    const preselect = window.__recruiterPreselect || null;
    window.__recruiterPreselect = null;

    const state = {
        tab: preselect?.tab || initialTab || 'jobs', // 'jobs' | 'ats' | 'copilot'
        jobs: [],
        jobFilter: '',
        jobsPage: 0,
        selectedJob: preselect?.job || null,
        chatScope: preselect?.chatScope || { mode: 'global', jobId: '', applicantId: '', label: 'My Jobs Talent Pool' }
    };

    container.innerHTML = `
        <div class="container page-shell">
            <div class="page-header">
                <div>
                    <div class="eyebrow-tag" style="margin-bottom: 10px;">${Icons.Layers} Recruiter Hub</div>
                    <h1 style="font-size: clamp(1.65rem, 3.2vw, 2.2rem);">Hiring &amp; AI ATS Console</h1>
                    <p>Post openings, review applicants on a dedicated pipeline screen, run ATS scoring, and ask Gemini RAG.</p>
                </div>

                <div class="tabs-header">
                    <button type="button" class="tab-btn ${state.tab === 'jobs' ? 'active' : ''}" data-rec-tab="jobs">${Icons.Briefcase} My Jobs</button>
                    <button type="button" class="tab-btn ${state.tab === 'ats' ? 'active' : ''}" data-rec-tab="ats">${Icons.Search} AI ATS Screening</button>
                    <button type="button" class="tab-btn ${state.tab === 'copilot' ? 'active' : ''}" data-rec-tab="copilot">${Icons.Chat} AI Co-Pilot</button>
                </div>
            </div>

            <div id="rec-tab-content"></div>
        </div>
    `;

    const tabContent = container.querySelector('#rec-tab-content');
    const tabBtns = container.querySelectorAll('[data-rec-tab]');

    function switchTab(nextTab, syncDrawer = true) {
        state.tab = nextTab;
        tabBtns.forEach(b => b.classList.toggle('active', b.dataset.recTab === nextTab));
        if (syncDrawer) onTabSync?.(nextTab);
        if (nextTab === 'jobs') renderJobsTab();
        else if (nextTab === 'ats') renderAtsTab();
        else renderCopilotTab();
    }

    window.__switchDashboardTab = (tab) => switchTab(tab, false);

    tabBtns.forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.recTab)));

    function goToApplicants(jobId) {
        const target = `recruiter/job/${encodeURIComponent(jobId)}/applicants`;
        if (onNavigate) onNavigate(target);
        else window.location.hash = target;
    }

    function goToScreeningHistory(jobId) {
        const target = `recruiter/job/${encodeURIComponent(jobId)}/screening-history`;
        if (onNavigate) onNavigate(target);
        else window.location.hash = target;
    }

    // =========================================================================
    // TAB 1: POST & MANAGE JOBS
    // =========================================================================
    async function renderJobsTab() {
        tabContent.innerHTML = `
            <div class="split-dashboard">
                <div class="card">
                    <h2 style="font-size: 1.25rem; margin-bottom: 6px;">Post New Opening</h2>
                    <p style="font-size: 0.86rem; margin-bottom: 18px;">Creates an active Bluewave role owned by your recruiter account.</p>
                    <form id="rec-create-job-form" class="form-grid">
                        <div class="form-group full-width">
                            <label class="form-label" for="job-title">Job Title *</label>
                            <input id="job-title" class="input-field" type="text" required placeholder="Senior Java Backend Engineer">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="job-dept">Department *</label>
                            <input id="job-dept" class="input-field" type="text" required placeholder="Java Engineering">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="job-loc">Location *</label>
                            <input id="job-loc" class="input-field" type="text" required placeholder="Remote / Bengaluru">
                        </div>
                        <div class="form-group full-width">
                            <label class="form-label" for="job-due">Application Deadline *</label>
                            <input id="job-due" class="input-field" type="date" required>
                        </div>
                        <div class="form-group full-width">
                            <label class="form-label" for="job-desc">Job Description &amp; Requirements *</label>
                            <textarea id="job-desc" class="textarea-field" rows="6" required placeholder="Describe required skills, responsibilities, or structured JSON..."></textarea>
                        </div>
                        <div class="full-width">
                            <button type="submit" class="btn btn-primary" style="width: 100%;" id="create-job-submit">
                                ${Icons.Plus} Publish Opening
                            </button>
                        </div>
                    </form>
                </div>

                <div style="display: flex; flex-direction: column; gap: 18px; min-width: 0;">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                        <h2 style="font-size: 1.25rem;">My Posted Roles</h2>
                        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                            <select id="rec-job-filter" class="select-field" style="width: auto;">
                                <option value="">All Statuses</option>
                                <option value="ACTIVE" ${state.jobFilter === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option>
                                <option value="DRAFT" ${state.jobFilter === 'DRAFT' ? 'selected' : ''}>DRAFT</option>
                                <option value="CLOSED" ${state.jobFilter === 'CLOSED' ? 'selected' : ''}>CLOSED</option>
                            </select>
                            <button type="button" class="btn btn-secondary btn-sm" id="rec-jobs-refresh">
                                ${Icons.Refresh} Refresh
                            </button>
                        </div>
                    </div>
                    <div id="rec-jobs-list">${renderSkeletonCardsHtml(2)}</div>
                </div>
            </div>
        `;

        tabContent.querySelector('#rec-job-filter')?.addEventListener('change', (e) => {
            state.jobFilter = e.target.value;
            state.jobsPage = 0;
            loadRecruiterJobs();
        });
        tabContent.querySelector('#rec-jobs-refresh')?.addEventListener('click', () => {
            const listEl = tabContent.querySelector('#rec-jobs-list');
            if (listEl) listEl.innerHTML = renderSkeletonCardsHtml(2);
            loadRecruiterJobs();
        });

        tabContent.querySelector('#rec-create-job-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = tabContent.querySelector('#create-job-submit');
            const dto = {
                title: tabContent.querySelector('#job-title').value.trim(),
                department: tabContent.querySelector('#job-dept').value.trim(),
                location: tabContent.querySelector('#job-loc').value.trim(),
                dueDate: tabContent.querySelector('#job-due').value,
                description: tabContent.querySelector('#job-desc').value.trim()
            };

            btn.disabled = true;
            btn.innerHTML = '<span class="spinner"></span> Publishing...';
            try {
                await createJob(dto);
                showToast('Job opening published!', 'success');
                e.target.reset();
                await loadRecruiterJobs();
            } catch (err) {
                showToast(err.message, 'error');
            } finally {
                btn.disabled = false;
                btn.innerHTML = `${Icons.Plus} Publish Opening`;
            }
        });

        await loadRecruiterJobs();
    }

    async function loadRecruiterJobs() {
        const listEl = tabContent.querySelector('#rec-jobs-list');
        if (!listEl) return;
        try {
            const res = await getAllJobs({ status: state.jobFilter, page: state.jobsPage, limit: 10 });
            const pageData = res?.data;
            const jobs = pageData?.content || [];
            state.jobs = jobs;

            if (jobs.length === 0) {
                listEl.innerHTML = `<div class="card" style="text-align: center; padding: 36px;"><p class="text-muted">No jobs created yet.</p></div>`;
                return;
            }

            listEl.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 14px;">
                    ${jobs.map(job => renderJobCardHtml(job, {
                        compact: true,
                        actionsHtml: `
                            <button type="button" class="btn btn-primary btn-xs" data-view-candidates="${escapeHtml(job.id)}">
                                ${Icons.Users} View Applicants
                            </button>
                            <button type="button" class="btn btn-secondary btn-xs" data-edit-job="${escapeHtml(job.id)}">
                                ${Icons.Edit} Edit
                            </button>
                            <button type="button" class="btn btn-ghost btn-xs" data-screen-job="${escapeHtml(job.id)}">
                                ${Icons.Search} AI Screen
                            </button>
                            <button type="button" class="btn btn-ghost btn-xs" data-screen-history="${escapeHtml(job.id)}">
                                ${Icons.FileText} Screening History
                            </button>
                            <button type="button" class="btn btn-ghost btn-xs" data-chat-job="${escapeHtml(job.id)}">
                                ${Icons.Chat} Ask AI
                            </button>
                        `
                    })).join('')}
                </div>
                ${renderPagination(pageData, 'rec-jobs')}
            `;

            listEl.querySelectorAll('[data-view-job-detail]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const target = `job/${btn.dataset.viewJobDetail}`;
                    if (onNavigate) onNavigate(target);
                    else window.location.hash = target;
                });
            });

            listEl.querySelectorAll('[data-view-candidates]').forEach(btn => {
                btn.addEventListener('click', () => goToApplicants(btn.dataset.viewCandidates));
            });

            listEl.querySelectorAll('[data-edit-job]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const job = jobs.find(j => j.id === btn.dataset.editJob);
                    if (job) openEditJobModal(job);
                });
            });

            listEl.querySelectorAll('[data-screen-job]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const job = jobs.find(j => j.id === btn.dataset.screenJob);
                    if (job) {
                        state.selectedJob = job;
                        switchTab('ats');
                    }
                });
            });

            listEl.querySelectorAll('[data-screen-history]').forEach(btn => {
                btn.addEventListener('click', () => goToScreeningHistory(btn.dataset.screenHistory));
            });

            listEl.querySelectorAll('[data-chat-job]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const job = jobs.find(j => j.id === btn.dataset.chatJob);
                    if (job) {
                        state.chatScope = { mode: 'job', jobId: job.id, applicantId: '', label: `Job: ${job.title}` };
                        switchTab('copilot');
                    }
                });
            });

            listEl.querySelectorAll('[data-page-action="rec-jobs"]').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.jobsPage = Number(btn.dataset.page);
                    loadRecruiterJobs();
                });
            });
        } catch (err) {
            showToast(err.message, 'error');
            listEl.innerHTML = `<div class="notice-banner warning">${escapeHtml(err.message)}</div>`;
        }
    }

    function openEditJobModal(job) {
        openModal({
            title: `Edit Job: ${job.title}`,
            subtitle: 'Update role metadata, deadline, or publishing status.',
            bodyHtml: `
                <form id="edit-job-form" class="form-grid">
                    <div class="form-group full-width">
                        <label class="form-label" for="ej-title">Title</label>
                        <input id="ej-title" class="input-field" type="text" value="${escapeHtml(job.title || '')}">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="ej-dept">Department</label>
                        <input id="ej-dept" class="input-field" type="text" value="${escapeHtml(job.department || '')}">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="ej-loc">Location</label>
                        <input id="ej-loc" class="input-field" type="text" value="${escapeHtml(job.location || '')}">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="ej-due">Due Date</label>
                        <input id="ej-due" class="input-field" type="date" value="${escapeHtml(String(job.dueDate || '').slice(0, 10))}">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="ej-status">Job Status</label>
                        <select id="ej-status" class="select-field">
                            <option value="ACTIVE" ${job.jobStatus === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option>
                            <option value="DRAFT" ${job.jobStatus === 'DRAFT' ? 'selected' : ''}>DRAFT</option>
                            <option value="CLOSED" ${job.jobStatus === 'CLOSED' ? 'selected' : ''}>CLOSED</option>
                        </select>
                    </div>
                    <div class="form-group full-width">
                        <label class="form-label" for="ej-desc">Description</label>
                        <textarea id="ej-desc" class="textarea-field" rows="5">${escapeHtml(job.description || '')}</textarea>
                    </div>
                    <div class="full-width" style="display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-secondary btn-sm" id="ej-cancel">Cancel</button>
                        <button type="submit" class="btn btn-primary btn-sm" id="ej-save">Save Changes</button>
                    </div>
                </form>
            `,
            onMount(body) {
                body.querySelector('#ej-cancel')?.addEventListener('click', closeModal);
                body.querySelector('#edit-job-form')?.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const btn = body.querySelector('#ej-save');
                    btn.disabled = true;
                    try {
                        await updateJob(job.id, {
                            title: body.querySelector('#ej-title').value.trim(),
                            department: body.querySelector('#ej-dept').value.trim(),
                            location: body.querySelector('#ej-loc').value.trim(),
                            dueDate: body.querySelector('#ej-due').value || null,
                            jobStatus: body.querySelector('#ej-status').value,
                            description: body.querySelector('#ej-desc').value.trim()
                        });
                        showToast('Job updated successfully!', 'success');
                        closeModal();
                        await loadRecruiterJobs();
                    } catch (err) {
                        showToast(err.message, 'error');
                    } finally {
                        if (document.body.contains(btn)) btn.disabled = false;
                    }
                });
            }
        });
    }

    // =========================================================================
    // TAB 2: AI ATS SCREENING
    // =========================================================================
    async function renderAtsTab() {
        if (state.jobs.length === 0) {
            try {
                const res = await getAllJobs({ page: 0, limit: 50 });
                state.jobs = res?.data?.content || [];
            } catch {
                // Keep empty list
            }
        }

        if (!state.chatScope.jobId && state.jobs.length > 0) {
            const firstJob = state.jobs[0];
            state.chatScope = {
                mode: 'job',
                jobId: firstJob.id,
                applicantId: '',
                label: `Job: ${firstJob.title}`
            };
        }

        const preselectedId = state.selectedJob?.id || state.jobs[0]?.id || '';

        tabContent.innerHTML = `
            <div class="two-col">
                <div class="card">
                    <h2 style="font-size: 1.25rem; margin-bottom: 8px;">Run Hybrid RRF + Gemini Screening</h2>
                    <p style="font-size: 0.88rem; margin-bottom: 18px;">
                        Evaluates active applicants against job requirements. Newly screened <code>APPLIED</code> candidates automatically move to <code>IN_REVIEW</code>.
                    </p>
                    <form id="ats-run-form" class="form-grid">
                        <div class="form-group full-width">
                            <label class="form-label" for="ats-job-select">Select Target Job *</label>
                            <select id="ats-job-select" class="select-field" required>
                                <option value="">-- Choose a posted job --</option>
                                ${state.jobs.map(j => `
                                    <option value="${escapeHtml(j.id)}" ${j.id === preselectedId ? 'selected' : ''}>
                                        ${escapeHtml(j.title)} (${escapeHtml(j.jobStatus)})
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="ats-top-n">Top N Candidates (1–500)</label>
                            <input id="ats-top-n" class="input-field" type="number" min="1" max="500" value="10" required>
                        </div>
                        <div class="form-group" style="justify-content: flex-end;">
                            <label class="checkbox-row" style="padding: 10px 0;">
                                <input id="ats-rescreen-all" type="checkbox">
                                <span>Re-screen already evaluated</span>
                            </label>
                        </div>
                        <div class="full-width" style="display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;">
                            <button type="button" class="btn btn-secondary" id="ats-history-btn">
                                ${Icons.FileText} View History
                            </button>
                            <button type="submit" class="btn btn-primary" id="ats-submit-btn">
                                ${Icons.Search} Screen Applicants
                            </button>
                        </div>
                    </form>
                </div>

                <div class="card" id="ats-results-card">
                    <h2 style="font-size: 1.25rem; margin-bottom: 8px;">Screening Leaderboard</h2>
                    <p class="text-muted">Select a Bluewave job and click <strong>Screen Applicants</strong> to inspect AI fit scores and gap analysis.</p>
                </div>
            </div>
        `;

        tabContent.querySelector('#ats-history-btn')?.addEventListener('click', () => {
            const jobId = tabContent.querySelector('#ats-job-select')?.value;
            if (!jobId) return showToast('Please select a job first.', 'error');
            goToScreeningHistory(jobId);
        });

        tabContent.querySelector('#ats-run-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const jobId = tabContent.querySelector('#ats-job-select').value;
            const topN = Math.min(500, Math.max(1, parseInt(tabContent.querySelector('#ats-top-n').value, 10) || 10));
            const rescreenAll = Boolean(tabContent.querySelector('#ats-rescreen-all')?.checked);
            const btn = tabContent.querySelector('#ats-submit-btn');
            const resultsCard = tabContent.querySelector('#ats-results-card');

            if (!jobId) return showToast('Please select a job first.', 'error');

            btn.disabled = true;
            btn.innerHTML = '<span class="spinner"></span> Screening...';
            resultsCard.innerHTML = `
                <div class="page-loader-card" style="padding: 40px 16px;">
                    <div class="loader-ring"></div>
                    <p style="margin-top: 14px; font-size: 0.9rem;">Running RRF hybrid retrieval and Gemini gap analysis...</p>
                </div>
            `;

            try {
                const res = await runAtsScreening({ jobId, topN, rescreenAll });
                const data = res?.data;
                renderAtsResults(resultsCard, data, res?.message);
                showToast(res?.message || `Screening finished in ${data?.processingTimeMs || 0}ms`, 'success');
            } catch (err) {
                showToast(err.message, 'error');
                resultsCard.innerHTML = `<div class="notice-banner warning">${escapeHtml(err.message)}</div>`;
            } finally {
                btn.disabled = false;
                btn.innerHTML = `${Icons.Search} Screen Applicants`;
            }
        });
    }

    function renderAtsResults(slot, data, apiMessage = '') {
        if (!data) {
            slot.innerHTML = `<p class="text-muted">No screening payload returned.</p>`;
            return;
        }
        const reqs = data.jdRequirements || {};
        const ranked = data.rankedCandidates || [];

        slot.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border-subtle);">
                <div>
                    <h2 style="font-size: 1.25rem;">${escapeHtml(data.jobTitle || 'ATS Results')}</h2>
                    <p style="font-size: 0.8rem;">
                        Pool: ${data.totalCandidatesInPool ?? 0} &mdash; Pre-filtered: ${data.totalCandidatesAfterPreFilter ?? 0} &mdash; Ranked: ${data.totalCandidatesRanked ?? ranked.length} (${data.processingTimeMs ?? 0}ms)
                    </p>
                </div>
                ${reqs.primaryTrack ? `<span class="pill-badge highlight">${escapeHtml(reqs.primaryTrack)}${reqs.minExperienceYears ? ` (${reqs.minExperienceYears}+ yrs)` : ''}</span>` : ''}
            </div>

            ${Array.isArray(reqs.requiredSkills) && reqs.requiredSkills.length > 0 ? `
                <div style="margin-bottom: 16px; display: flex; flex-wrap: wrap; gap: 6px;">
                    ${reqs.requiredSkills.map(s => `<span class="pill-badge">${escapeHtml(s)}</span>`).join('')}
                </div>
            ` : ''}

            ${ranked.length === 0 ? `<div class="notice-banner info">${escapeHtml(apiMessage || 'No unscreened active candidates remain for this job.')}</div>` : `
                <div style="display: flex; flex-direction: column; gap: 14px; max-height: 620px; overflow-y: auto;">
                    ${ranked.map(c => `
                        <div style="padding: 16px; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); background: var(--bg-secondary);">
                            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap; margin-bottom: 8px;">
                                <div>
                                    <span style="font-weight: 700;">#${c.rank}</span>
                                    <strong style="font-size: 1.05rem; margin-left: 6px;">${escapeHtml(c.candidateName || 'Candidate')}</strong>
                                    <div style="font-size: 0.78rem;" class="text-secondary">
                                        Track: ${escapeHtml(c.primaryTrack || 'N/A')} &mdash; Exp: ${c.experienceYears ?? 'N/A'} yrs &mdash; RRF: ${(c.retrievalScore ?? 0).toFixed(3)}
                                    </div>
                                </div>
                                <span class="pill-badge highlight">${c.aiFitScore ?? 0}% Fit</span>
                            </div>

                            ${c.keySkills ? `<p style="font-size: 0.8rem; margin-bottom: 8px;"><strong>Skills:</strong> ${escapeHtml(c.keySkills)}</p>` : ''}
                            <p style="font-size: 0.88rem; margin-bottom: 10px; color: var(--text-primary);">${escapeHtml(c.aiSummary || '')}</p>

                            <div class="two-col" style="gap: 10px; font-size: 0.78rem;">
                                <div class="notice-banner info" style="padding: 8px 10px;">
                                    <div>
                                        <strong>Satisfied (${(c.satisfiedRequirements || []).length}):</strong><br>
                                        ${escapeHtml((c.satisfiedRequirements || []).join(', ') || 'None')}
                                    </div>
                                </div>
                                <div class="notice-banner warning" style="padding: 8px 10px;">
                                    <div>
                                        <strong>Gaps (${(c.missingRequirements || []).length}):</strong><br>
                                        ${escapeHtml((c.missingRequirements || []).join(', ') || 'None')}
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
        `;
    }

    // =========================================================================
    // TAB 3: RECRUITER AI CO-PILOT (Unified /api/v1/assistant/chat)
    // =========================================================================
    async function renderCopilotTab() {
        if (state.jobs.length === 0) {
            try {
                const res = await getAllJobs({ page: 0, limit: 50 });
                state.jobs = res?.data?.content || [];
            } catch {
                // Keep empty list
            }
        }

        if (!state.chatScope.jobId && state.jobs.length > 0) {
            const firstJob = state.jobs[0];
            state.chatScope = {
                mode: 'job',
                jobId: firstJob.id,
                applicantId: '',
                label: `Job: ${firstJob.title}`
            };
        }

        tabContent.innerHTML = `
            <div class="chat-container">
                <div class="chat-layout">
                    <div class="chat-sidebar">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border-subtle);">
                            <strong style="font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.04em;" class="text-secondary">Sessions</strong>
                            <button type="button" class="btn btn-secondary btn-xs" id="copilot-new-btn">${Icons.Plus} New</button>
                        </div>
                        <div id="copilot-sessions-list" style="flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;"></div>
                    </div>

                    <div class="chat-main">
                        <div class="chat-header">
                            <div style="display: flex; flex-direction: column; gap: 6px; min-width: 0; flex: 1;">
                                <h3 style="font-size: 1.05rem;">Recruiter AI Co-Pilot</h3>
                                <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                                    <select id="copilot-scope-job" class="select-field" style="width: auto; min-width: 170px; min-height: 34px; padding: 5px 32px 5px 10px; font-size: 0.8rem;" aria-label="Filter AI scope by job">
                                        ${state.jobs.length === 0
                                            ? `<option value="">No jobs posted yet</option>`
                                            : state.jobs.map(j => `
                                                <option value="${escapeHtml(j.id)}" ${j.id === state.chatScope.jobId ? 'selected' : ''}>
                                                    Job: ${escapeHtml(j.title)}
                                                </option>
                                            `).join('')}
                                    </select>
                                    <select id="copilot-scope-cand" class="select-field" style="width: auto; min-width: 175px; min-height: 34px; padding: 5px 32px 5px 10px; font-size: 0.8rem;" aria-label="Filter AI scope by candidate" ${!state.chatScope.jobId ? 'disabled' : ''}>
                                        <option value="">All Applicants in Job</option>
                                    </select>
                                </div>
                            </div>
                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                <label for="copilot-topk" style="font-size: 0.78rem;">TopK</label>
                                <input id="copilot-topk" class="input-field" type="number" min="1" max="50" value="4" style="width: 68px; min-height: 34px; padding: 5px 8px;">
                                <button type="button" class="btn btn-secondary btn-xs" id="copilot-delete-active-btn" title="Delete current chat session">
                                    ${Icons.Trash} Delete Chat
                                </button>
                            </div>
                        </div>

                        <div class="chat-viewport" id="copilot-viewport"></div>

                        <div class="chat-footer">
                            <div class="prompt-chips">
                                <button type="button" class="prompt-chip" data-chip="Find candidates with Java 17+, Spring Boot, and PostgreSQL experience.">Java &amp; Spring Boot</button>
                                <button type="button" class="prompt-chip" data-chip="Which candidates have shipped production Flutter apps?">Flutter Mobile Devs</button>
                                <button type="button" class="prompt-chip" data-chip="Summarize strengths and missing qualifications for the top applicants.">Compare Applicants</button>
                            </div>
                            <div class="chat-input-row">
                                <input id="copilot-input" class="input-field" type="text" placeholder="Ask grounded questions about candidates...">
                                <button type="button" class="btn btn-primary" id="copilot-send-btn">${Icons.Send} Send</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const sessionsList = tabContent.querySelector('#copilot-sessions-list');
        const viewport = tabContent.querySelector('#copilot-viewport');
        const input = tabContent.querySelector('#copilot-input');
        const sendBtn = tabContent.querySelector('#copilot-send-btn');
        const scopeJobSel = tabContent.querySelector('#copilot-scope-job');
        const scopeCandSel = tabContent.querySelector('#copilot-scope-cand');

        async function populateCandidatesForScope(jobId, preselectedApplicantId = '') {
            if (!scopeCandSel) return;
            if (!jobId) {
                scopeCandSel.innerHTML = `<option value="">All Applicants in Job</option>`;
                scopeCandSel.disabled = true;
                return;
            }
            scopeCandSel.disabled = true;
            scopeCandSel.innerHTML = `<option value="">Loading candidates...</option>`;
            try {
                const res = await getJobCandidates(jobId, { page: 0, limit: 100 });
                const list = res?.data?.content || [];
                scopeCandSel.innerHTML = `
                    <option value="">All Applicants in Job (${list.length})</option>
                    ${list.map(c => `
                        <option value="${escapeHtml(c.applicantId)}" ${c.applicantId === preselectedApplicantId ? 'selected' : ''}>
                            ${escapeHtml(c.candidateName || 'Candidate')} (${escapeHtml(c.applicationStatus || '')})
                        </option>
                    `).join('')}
                `;
                scopeCandSel.disabled = false;
            } catch {
                scopeCandSel.innerHTML = `<option value="">All Applicants in Job</option>`;
                scopeCandSel.disabled = false;
            }
        }

        scopeJobSel?.addEventListener('change', async () => {
            const jobId = scopeJobSel.value;
            const job = state.jobs.find(j => j.id === jobId);
            state.chatScope = jobId
                ? { mode: 'job', jobId, applicantId: '', label: `Job: ${job?.title || jobId}` }
                : { mode: 'global', jobId: '', applicantId: '', label: 'My Jobs Talent Pool' };
            await populateCandidatesForScope(jobId, '');
        });

        scopeCandSel?.addEventListener('change', () => {
            const applicantId = scopeCandSel.value;
            const jobId = scopeJobSel?.value || '';
            const candName = scopeCandSel.options[scopeCandSel.selectedIndex]?.text || 'Candidate';
            if (applicantId && jobId) {
                state.chatScope = { mode: 'candidate', jobId, applicantId, label: candName };
            } else if (jobId) {
                const job = state.jobs.find(j => j.id === jobId);
                state.chatScope = { mode: 'job', jobId, applicantId: '', label: `Job: ${job?.title || jobId}` };
            }
        });

        if (state.chatScope.jobId) {
            populateCandidatesForScope(state.chatScope.jobId, state.chatScope.applicantId);
        }

        function removeSessionAndSelectNext(sessionId) {
            const remaining = deleteSession(sessionId);
            if (!getActiveSessionId() && remaining.length > 0) {
                setActiveSessionId(remaining[0].id);
            }
            renderSessions();
            renderMessages();
            showToast('Chat session deleted.', 'info');
        }

        function renderSessions() {
            const sessions = getAllSessions();
            const activeId = getActiveSessionId();
            const delActiveBtn = tabContent.querySelector('#copilot-delete-active-btn');
            if (delActiveBtn) delActiveBtn.disabled = !activeId;

            if (sessions.length === 0) {
                sessionsList.innerHTML = `<p class="text-muted" style="font-size: 0.8rem;">No active sessions</p>`;
                return;
            }
            sessionsList.innerHTML = sessions.map(s => `
                <div class="chat-session-row ${s.id === activeId ? 'active' : ''}" data-session-id="${escapeHtml(s.id)}">
                    <span class="chat-session-title">${escapeHtml(s.title || 'Chat')}</span>
                    <button type="button" class="chat-session-del" data-del-session="${escapeHtml(s.id)}" title="Delete chat" aria-label="Delete chat">${Icons.Trash}</button>
                </div>
            `).join('');

            sessionsList.querySelectorAll('[data-session-id]').forEach(row => {
                row.addEventListener('click', (e) => {
                    if (e.target.closest('[data-del-session]')) return;
                    const id = row.dataset.sessionId;
                    setActiveSessionId(id);
                    renderSessions();
                    renderMessages();
                    syncHistory(id);
                });
            });

            sessionsList.querySelectorAll('[data-del-session]').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    removeSessionAndSelectNext(btn.dataset.delSession);
                });
            });
        }

        tabContent.querySelector('#copilot-delete-active-btn')?.addEventListener('click', () => {
            const activeId = getActiveSessionId();
            if (!activeId) return;
            removeSessionAndSelectNext(activeId);
        });

        function renderMessages(isThinking = false) {
            const activeId = getActiveSessionId();
            const session = getAllSessions().find(s => s.id === activeId);
            if ((!session || !session.messages?.length) && !isThinking) {
                viewport.innerHTML = `<p class="text-muted" style="text-align: center; padding: 48px;">Ask anything about applicants across your posted Bluewave jobs.</p>`;
                return;
            }
            const msgsHtml = (session?.messages || []).map(m => `
                <div class="chat-message ${m.sender === 'user' ? 'user' : 'ai'}">
                    <div class="message-bubble">${escapeHtml(m.text).replace(/\n/g, '<br>')}</div>
                </div>
            `).join('');

            const thinkingHtml = isThinking ? `
                <div class="chat-message ai">
                    <div class="message-bubble chat-thinking-bubble">
                        ${Icons.AiAgent}
                        <span>Thinking</span>
                        <span class="thinking-dots" aria-hidden="true"><span></span><span></span><span></span></span>
                    </div>
                </div>
            ` : '';

            viewport.innerHTML = msgsHtml + thinkingHtml;
            viewport.scrollTop = viewport.scrollHeight;
        }

        async function syncHistory(id) {
            try {
                const res = await getChatHistory(id, {
                    jobId: state.chatScope.jobId,
                    applicantId: state.chatScope.applicantId
                });
                const lines = res?.data || [];
                const parsed = [];
                for (let i = 0; i < lines.length; i++) {
                    const line = String(lines[i]).trim();
                    if (line === 'USER:' && i + 1 < lines.length) parsed.push({ sender: 'user', text: lines[++i] });
                    else if (line === 'ASSISTANT:' && i + 1 < lines.length) parsed.push({ sender: 'ai', text: lines[++i] });
                }
                if (parsed.length > 0) {
                    const sess = getAllSessions().find(s => s.id === id);
                    if (sess) {
                        sess.messages = parsed;
                        saveSession(sess);
                        if (getActiveSessionId() === id) renderMessages();
                    }
                }
            } catch {
                // Ignore if Redis history is empty/expired
            }
        }

        async function sendMessage() {
            const question = input.value.trim();
            if (!question) return;
            if (!state.chatScope.jobId) {
                showToast('Please select a job first.', 'error');
                return;
            }

            let activeId = getActiveSessionId();
            if (!activeId) {
                activeId = crypto.randomUUID ? crypto.randomUUID() : `sess-${Date.now()}`;
                setActiveSessionId(activeId);
            }

            let session = getAllSessions().find(s => s.id === activeId) || {
                id: activeId,
                title: question.slice(0, 32),
                messages: []
            };
            session.messages.push({ sender: 'user', text: question });
            saveSession(session);

            input.value = '';
            renderSessions();
            renderMessages(true);

            const topK = Math.max(1, parseInt(tabContent.querySelector('#copilot-topk').value, 10) || 4);
            sendBtn.disabled = true;
            sendBtn.innerHTML = '<span class="spinner"></span> Thinking...';

            try {
                const res = await assistantChat({
                    question,
                    conversationId: activeId,
                    jobId: state.chatScope.jobId || null,
                    applicantId: state.chatScope.applicantId || null
                }, topK);

                const answer = res?.data?.answer || 'No response generated.';
                session.messages.push({ sender: 'ai', text: answer });
                saveSession(session);
                renderMessages(false);
            } catch (err) {
                renderMessages(false);
                showToast(err.message, 'error');
            } finally {
                sendBtn.disabled = false;
                sendBtn.innerHTML = `${Icons.Send} Send`;
            }
        }

        tabContent.querySelector('#copilot-new-btn')?.addEventListener('click', () => {
            const newId = crypto.randomUUID ? crypto.randomUUID() : `sess-${Date.now()}`;
            setActiveSessionId(newId);
            saveSession({ id: newId, title: 'New Conversation', messages: [] });
            renderSessions();
            renderMessages();
        });

        sendBtn?.addEventListener('click', sendMessage);
        input?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
        tabContent.querySelectorAll('[data-chip]').forEach(chip => {
            chip.addEventListener('click', () => {
                input.value = chip.dataset.chip;
                sendMessage();
            });
        });

        renderSessions();
        renderMessages();
    }

    switchTab(state.tab, false);
}

