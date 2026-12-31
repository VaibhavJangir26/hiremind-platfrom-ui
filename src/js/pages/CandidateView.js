import {
    getAllJobs,
    getMyApplications,
    withdrawApplication,
    getMyProfile,
    updateMyProfile,
    changePassword
} from '../api.js';
import { auth } from '../utils/auth.js';
import { escapeHtml, formatDateTime, renderStatusBadge, renderPagination, getInitials } from '../utils/dom.js';
import { Icons } from '../components/Icons.js';
import { openAuthModal } from '../components/AuthModal.js';
import { openApplyModal } from '../components/ApplyModal.js';
import { openModal, closeModal } from '../components/Modal.js';
import { renderJobCardHtml } from '../components/JobCard.js';
import { renderSkeletonCardsHtml, renderTableLoaderHtml, renderPageLoaderHtml } from '../components/Loader.js';
import { showToast } from '../components/Toast.js';

export function renderCandidateView(container, { onNavigate, initialTab = 'jobs', onTabSync } = {}) {
    if (!auth.isAuthenticated()) {
        renderGate(container, 'Sign In Required', 'Please sign in or create a Bluewave candidate account to browse openings, save your profile, and track applications.');
        return;
    }

    if (!auth.isCandidate() && auth.isRecruiter()) {
        renderGate(container, 'Candidate Role Required', 'You are currently signed in with ROLE_RECRUITER. Application submission endpoints require ROLE_CANDIDATE.', true);
        return;
    }

    const state = {
        tab: initialTab || 'jobs', // 'jobs' | 'applications' | 'profile'
        jobStatusFilter: 'ACTIVE',
        jobPage: 0,
        appStatusFilter: '',
        appDateFilter: '',
        appPage: 0,
        appliedStatusByJobId: new Map(),
        profile: null,
        avatarFile: null
    };

    container.innerHTML = `
        <div class="container page-shell">
            <div class="page-header">
                <div>
                    <div class="eyebrow-tag" style="margin-bottom: 10px;">${Icons.User} Candidate Portal</div>
                    <h1 style="font-size: clamp(1.65rem, 3.2vw, 2.2rem);">Bluewave Candidate Portal</h1>
                    <p>Save your details once, apply across multiple Java and Flutter roles, and track every application status.</p>
                </div>

                <div class="tabs-header">
                    <button type="button" class="tab-btn active" data-cand-tab="jobs">${Icons.Briefcase} Open Roles</button>
                    <button type="button" class="tab-btn" data-cand-tab="applications">${Icons.FileText} My Applications</button>
                    <button type="button" class="tab-btn" data-cand-tab="profile">${Icons.User} My Profile</button>
                </div>
            </div>

            <div id="cand-tab-content"></div>
        </div>
    `;

    const tabContent = container.querySelector('#cand-tab-content');
    const tabBtns = container.querySelectorAll('[data-cand-tab]');

    function switchTab(nextTab, syncDrawer = true) {
        state.tab = nextTab;
        tabBtns.forEach(b => b.classList.toggle('active', b.dataset.candTab === nextTab));
        if (syncDrawer) onTabSync?.(nextTab);
        if (nextTab === 'jobs') renderJobsTab();
        else if (nextTab === 'applications') renderApplicationsTab();
        else renderProfileTab();
    }

    window.__switchDashboardTab = (tab) => switchTab(tab, false);

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.candTab));
    });

    async function syncAppliedJobs() {
        try {
            const res = await getMyApplications({ page: 0, limit: 100 });
            const items = res?.data?.content || [];
            const nextMap = new Map();
            items.forEach(a => {
                if (a.jobId) nextMap.set(a.jobId, a.applicationStatus);
            });
            state.appliedStatusByJobId = nextMap;
        } catch {
            // Non-blocking pre-sync
        }
    }

    async function renderJobsTab() {
        tabContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 18px;">
                <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                    <label class="form-label" for="cand-job-status-filter">Job Status</label>
                    <select id="cand-job-status-filter" class="select-field" style="width: auto;">
                        <option value="ACTIVE" ${state.jobStatusFilter === 'ACTIVE' ? 'selected' : ''}>Active Openings</option>
                        <option value="" ${state.jobStatusFilter === '' ? 'selected' : ''}>All Active</option>
                    </select>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" id="cand-jobs-refresh">
                    ${Icons.Refresh} Refresh
                </button>
            </div>
            <div id="cand-jobs-list">${renderSkeletonCardsHtml(3)}</div>
        `;

        tabContent.querySelector('#cand-job-status-filter')?.addEventListener('change', (e) => {
            state.jobStatusFilter = e.target.value;
            state.jobPage = 0;
            loadJobs();
        });
        tabContent.querySelector('#cand-jobs-refresh')?.addEventListener('click', async () => {
            const listEl = tabContent.querySelector('#cand-jobs-list');
            if (listEl) listEl.innerHTML = renderSkeletonCardsHtml(3);
            await syncAppliedJobs();
            await loadJobs();
        });

        await syncAppliedJobs();
        await loadJobs();
    }

    async function loadJobs() {
        const listEl = tabContent.querySelector('#cand-jobs-list');
        if (!listEl) return;
        try {
            const res = await getAllJobs({ status: state.jobStatusFilter, page: state.jobPage, limit: 9 });
            const pageData = res?.data;
            const jobs = pageData?.content || [];

            if (jobs.length === 0) {
                listEl.innerHTML = `<div class="card" style="text-align: center; padding: 40px;"><h3>No matching jobs found</h3><p>Check back later for new Bluewave engineering openings.</p></div>`;
                return;
            }

            listEl.innerHTML = `
                <div class="jobs-grid">
                    ${jobs.map(job => {
                        const appliedStatus = state.appliedStatusByJobId.get(job.id);
                        const isActive = job.jobStatus === 'ACTIVE';
                        const actionsHtml = appliedStatus
                            ? `${renderStatusBadge(appliedStatus)}
                               <button type="button" class="btn btn-ghost btn-xs" data-view-apps="true">View Status</button>`
                            : `<button type="button" class="btn btn-primary btn-xs" data-apply-id="${escapeHtml(job.id)}" ${!isActive ? 'disabled' : ''}>
                                   ${isActive ? `Apply Now ${Icons.ArrowRight}` : 'Applications Closed'}
                               </button>`;
                        return renderJobCardHtml(job, { actionsHtml });
                    }).join('')}
                </div>
                ${renderPagination(pageData, 'cand-jobs')}
            `;

            listEl.querySelectorAll('[data-view-job-detail]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const target = `job/${btn.dataset.viewJobDetail}`;
                    if (onNavigate) onNavigate(target);
                    else window.location.hash = target;
                });
            });

            listEl.querySelectorAll('[data-apply-id]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const job = jobs.find(j => j.id === btn.dataset.applyId);
                    if (!job) return;
                    openApplyModal(job, {
                        onSubmitted: async () => {
                            await syncAppliedJobs();
                            await loadJobs();
                        }
                    });
                });
            });

            listEl.querySelectorAll('[data-view-apps]').forEach(btn => {
                btn.addEventListener('click', () => switchTab('applications'));
            });

            listEl.querySelectorAll('[data-page-action="cand-jobs"]').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.jobPage = Number(btn.dataset.page);
                    loadJobs();
                });
            });
        } catch (err) {
            showToast(err.message, 'error');
            listEl.innerHTML = `<div class="notice-banner warning">${escapeHtml(err.message)}</div>`;
        }
    }

    async function renderApplicationsTab() {
        tabContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 14px; margin-bottom: 18px; padding-bottom: 18px; border-bottom: 1px solid var(--border-subtle);">
                <div style="display: flex; flex-wrap: wrap; gap: 12px; flex: 1; min-width: 240px;">
                    <div class="form-group">
                        <label class="form-label" for="app-status-filter">Status</label>
                        <select id="app-status-filter" class="select-field">
                            <option value="">All Statuses</option>
                            <option value="APPLIED" ${state.appStatusFilter === 'APPLIED' ? 'selected' : ''}>APPLIED</option>
                            <option value="IN_REVIEW" ${state.appStatusFilter === 'IN_REVIEW' ? 'selected' : ''}>IN REVIEW</option>
                            <option value="SHORTLISTED" ${state.appStatusFilter === 'SHORTLISTED' ? 'selected' : ''}>SHORTLISTED</option>
                            <option value="REJECTED" ${state.appStatusFilter === 'REJECTED' ? 'selected' : ''}>REJECTED</option>
                            <option value="WITHDRAWN" ${state.appStatusFilter === 'WITHDRAWN' ? 'selected' : ''}>WITHDRAWN</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="app-date-filter">Applied Date</label>
                        <input id="app-date-filter" class="input-field" type="date" value="${escapeHtml(state.appDateFilter)}">
                    </div>
                </div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-ghost btn-sm" id="app-clear-filters">Clear</button>
                    <button type="button" class="btn btn-secondary btn-sm" id="app-refresh-btn">${Icons.Refresh} Refresh</button>
                </div>
            </div>
            <div id="cand-apps-table-slot">${renderTableLoaderHtml(4)}</div>
        `;

        tabContent.querySelector('#app-status-filter')?.addEventListener('change', (e) => {
            state.appStatusFilter = e.target.value;
            state.appPage = 0;
            loadApplications();
        });
        tabContent.querySelector('#app-date-filter')?.addEventListener('change', (e) => {
            state.appDateFilter = e.target.value;
            state.appPage = 0;
            loadApplications();
        });
        tabContent.querySelector('#app-clear-filters')?.addEventListener('click', () => {
            state.appStatusFilter = '';
            state.appDateFilter = '';
            state.appPage = 0;
            renderApplicationsTab();
        });
        tabContent.querySelector('#app-refresh-btn')?.addEventListener('click', () => {
            const slot = tabContent.querySelector('#cand-apps-table-slot');
            if (slot) slot.innerHTML = renderTableLoaderHtml(4);
            loadApplications();
        });

        await loadApplications();
    }

    function openWithdrawConfirmModal(app) {
        openModal({
            title: 'Withdraw Application?',
            subtitle: `${app.jobTitle || 'Role'} — ${app.department || ''}`,
            bodyHtml: `
                <div style="display: flex; flex-direction: column; gap: 16px;">
                    <div class="notice-banner warning">
                        <span>Withdrawing removes your candidacy from recruiter ATS screening and marks this application as <strong>WITHDRAWN</strong>. This cannot be undone.</span>
                    </div>
                    <div style="display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-secondary btn-sm" id="withdraw-cancel-btn">Keep Application</button>
                        <button type="button" class="btn btn-primary btn-sm" id="withdraw-confirm-btn">Confirm Withdraw</button>
                    </div>
                </div>
            `,
            onMount(body) {
                body.querySelector('#withdraw-cancel-btn')?.addEventListener('click', closeModal);
                body.querySelector('#withdraw-confirm-btn')?.addEventListener('click', async () => {
                    const btn = body.querySelector('#withdraw-confirm-btn');
                    btn.disabled = true;
                    btn.innerHTML = '<span class="spinner"></span> Withdrawing...';
                    try {
                        const res = await withdrawApplication(app.id);
                        showToast(res?.message || 'Application withdrawn.', 'info');
                        closeModal();
                        await syncAppliedJobs();
                        await loadApplications();
                    } catch (err) {
                        showToast(err.message, 'error');
                        if (document.body.contains(btn)) {
                            btn.disabled = false;
                            btn.textContent = 'Confirm Withdraw';
                        }
                    }
                });
            }
        });
    }

    async function loadApplications() {
        const slot = tabContent.querySelector('#cand-apps-table-slot');
        if (!slot) return;
        try {
            const res = await getMyApplications({
                status: state.appStatusFilter,
                date: state.appDateFilter,
                page: state.appPage,
                limit: 10
            });
            const pageData = res?.data;
            const apps = pageData?.content || [];

            if (apps.length === 0) {
                slot.innerHTML = `
                    <div class="card" style="text-align: center; padding: 44px;">
                        <h3 style="margin-bottom: 8px;">No Applications Found</h3>
                        <p style="margin-bottom: 16px;">Browse Bluewave open positions and submit your first application.</p>
                        <button type="button" class="btn btn-primary btn-sm" id="empty-browse-jobs">Browse Open Roles</button>
                    </div>
                `;
                slot.querySelector('#empty-browse-jobs')?.addEventListener('click', () => switchTab('jobs'));
                return;
            }

            slot.innerHTML = `
                <div class="table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Role &amp; Department</th>
                                <th>Location</th>
                                <th>Applied On</th>
                                <th>Status</th>
                                <th>Resume</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${apps.map(app => {
                                const canWithdraw = app.applicationStatus !== 'WITHDRAWN' && app.applicationStatus !== 'REJECTED';
                                return `
                                    <tr>
                                        <td>
                                            <strong>${escapeHtml(app.jobTitle || 'Role')}</strong><br>
                                            <span class="text-secondary" style="font-size: 0.78rem;">${escapeHtml(app.department || '')}</span>
                                            ${app.coverLetter ? `<div style="font-size: 0.76rem; margin-top: 4px; max-width: 240px;" class="text-muted">"${escapeHtml(app.coverLetter)}"</div>` : ''}
                                        </td>
                                        <td>${escapeHtml(app.location || '—')}</td>
                                        <td>${formatDateTime(app.appliedAt)}</td>
                                        <td>${renderStatusBadge(app.applicationStatus)}</td>
                                        <td>
                                            ${app.resumeUrl
                                                ? `<a href="${escapeHtml(app.resumeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-xs">${Icons.ExternalLink} View PDF</a>`
                                                : '<span class="text-muted">—</span>'}
                                        </td>
                                        <td>
                                            ${canWithdraw
                                                ? `<button type="button" class="btn btn-ghost btn-xs" data-withdraw-id="${escapeHtml(app.id)}">Withdraw</button>`
                                                : '<span class="text-muted" style="font-size: 0.76rem;">Closed</span>'}
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
                ${renderPagination(pageData, 'cand-apps')}
            `;

            slot.querySelectorAll('[data-withdraw-id]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const app = apps.find(a => a.id === btn.dataset.withdrawId);
                    if (app) openWithdrawConfirmModal(app);
                });
            });

            slot.querySelectorAll('[data-page-action="cand-apps"]').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.appPage = Number(btn.dataset.page);
                    loadApplications();
                });
            });
        } catch (err) {
            showToast(err.message, 'error');
            slot.innerHTML = `<div class="notice-banner warning">${escapeHtml(err.message)}</div>`;
        }
    }

    async function renderProfileTab() {
        tabContent.innerHTML = renderPageLoaderHtml('Loading Profile...', 'Fetching your candidate profile');
        try {
            const res = await getMyProfile();
            const profile = res?.data || {};
            state.profile = profile;
            state.avatarFile = null;
            auth.setAvatarUrl(profile.avatarUrl || '');

            const dobDate = profile.dateOfBirth ? String(profile.dateOfBirth).slice(0, 10) : '';
            const addr = profile.address || {};

            tabContent.innerHTML = `
                <div class="two-col">
                    <div class="card">
                        <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 22px; padding-bottom: 18px; border-bottom: 1px solid var(--border-subtle); flex-wrap: wrap;">
                            <div id="profile-avatar-preview" class="user-avatar-mini" style="width: 58px; height: 58px; font-size: 1.2rem;">
                                ${profile.avatarUrl
                                    ? `<img src="${escapeHtml(profile.avatarUrl)}" alt="Avatar">`
                                    : escapeHtml(getInitials(profile.fullName || profile.username))}
                            </div>
                            <div style="min-width: 0;">
                                <h2 style="font-size: 1.35rem; word-break: break-word;">${escapeHtml(profile.fullName || profile.username || 'Candidate')}</h2>
                                <p style="font-size: 0.84rem; word-break: break-all;">@${escapeHtml(profile.username || '')} &mdash; ${escapeHtml(profile.email || '')}</p>
                            </div>
                        </div>

                        <form id="cand-profile-form" class="form-grid">
                            <div class="form-group">
                                <label class="form-label" for="prof-fullname">Full Name</label>
                                <input id="prof-fullname" class="input-field" type="text" value="${escapeHtml(profile.fullName || '')}" placeholder="Riya Sharma">
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="prof-mobile">Mobile Number (10 digits)</label>
                                <input id="prof-mobile" class="input-field" type="text" pattern="\\d{10}" maxlength="10" value="${escapeHtml(profile.mobileNo || '')}" placeholder="9876543210">
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="prof-gender">Gender</label>
                                <select id="prof-gender" class="select-field">
                                    <option value="">Select gender</option>
                                    <option value="MALE" ${profile.gender === 'MALE' ? 'selected' : ''}>MALE</option>
                                    <option value="FEMALE" ${profile.gender === 'FEMALE' ? 'selected' : ''}>FEMALE</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="prof-dob">Date of Birth</label>
                                <input id="prof-dob" class="input-field" type="date" value="${escapeHtml(dobDate)}">
                            </div>

                            <div class="form-group full-width">
                                <label class="form-label" for="prof-address">Street Address</label>
                                <input id="prof-address" class="input-field" type="text" value="${escapeHtml(addr.address || '')}" placeholder="House / Street / Locality">
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="prof-city">City</label>
                                <input id="prof-city" class="input-field" type="text" value="${escapeHtml(addr.city || '')}" placeholder="Bengaluru">
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="prof-state">State</label>
                                <input id="prof-state" class="input-field" type="text" value="${escapeHtml(addr.state || '')}" placeholder="Karnataka">
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="prof-postcode">Postcode</label>
                                <input id="prof-postcode" class="input-field" type="number" min="0" value="${escapeHtml(addr.postcode || '')}" placeholder="560001">
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="prof-avatar">Profile Photo (Optional)</label>
                                <input id="prof-avatar" class="input-field" type="file" accept="image/*">
                            </div>

                            <div class="full-width" style="display: flex; justify-content: flex-end; margin-top: 6px;">
                                <button type="submit" class="btn btn-primary" id="save-profile-btn">Save Profile Changes</button>
                            </div>
                        </form>
                    </div>

                    <div class="card">
                        <h3 style="font-size: 1.25rem; margin-bottom: 6px;">Account Security</h3>
                        <p style="font-size: 0.86rem; margin-bottom: 18px;">Update your password using your current credentials.</p>
                        <form id="cand-password-form" class="form-grid">
                            <div class="form-group full-width">
                                <label class="form-label" for="cp-old">Current Password</label>
                                <input id="cp-old" class="input-field" type="password" required minlength="8">
                            </div>
                            <div class="form-group full-width">
                                <label class="form-label" for="cp-new">New Password (min 8 chars)</label>
                                <input id="cp-new" class="input-field" type="password" required minlength="8">
                            </div>
                            <div class="full-width" style="display: flex; justify-content: flex-end;">
                                <button type="submit" class="btn btn-secondary btn-sm" id="cp-submit-btn">Change Password</button>
                            </div>
                        </form>
                    </div>
                </div>
            `;

            const avatarInput = tabContent.querySelector('#prof-avatar');
            avatarInput?.addEventListener('change', (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                state.avatarFile = file;
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const prev = tabContent.querySelector('#profile-avatar-preview');
                    if (prev) prev.innerHTML = `<img src="${ev.target.result}" alt="Preview">`;
                };
                reader.readAsDataURL(file);
            });

            tabContent.querySelector('#cand-profile-form')?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = tabContent.querySelector('#save-profile-btn');
                const dobVal = tabContent.querySelector('#prof-dob').value;
                const mobileVal = tabContent.querySelector('#prof-mobile').value.trim();
                const genderVal = tabContent.querySelector('#prof-gender').value;
                const postcodeRaw = tabContent.querySelector('#prof-postcode').value.trim();

                const dto = {
                    fullName: tabContent.querySelector('#prof-fullname').value.trim() || null,
                    mobileNo: mobileVal || null,
                    gender: genderVal || null,
                    dateOfBirth: dobVal ? `${dobVal}T00:00:00` : null,
                    address: {
                        address: tabContent.querySelector('#prof-address').value.trim(),
                        city: tabContent.querySelector('#prof-city').value.trim(),
                        state: tabContent.querySelector('#prof-state').value.trim(),
                        postcode: postcodeRaw ? parseInt(postcodeRaw, 10) : 0
                    }
                };

                btn.disabled = true;
                btn.innerHTML = '<span class="spinner"></span> Saving...';
                try {
                    const updated = await updateMyProfile(dto, state.avatarFile);
                    if (updated?.data?.avatarUrl !== undefined) {
                        auth.setAvatarUrl(updated.data.avatarUrl || '');
                    }
                    showToast('Profile saved successfully!', 'success');
                    await renderProfileTab();
                } catch (err) {
                    showToast(err.message, 'error');
                } finally {
                    if (document.body.contains(btn)) {
                        btn.disabled = false;
                        btn.textContent = 'Save Profile Changes';
                    }
                }
            });

            tabContent.querySelector('#cand-password-form')?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const btn = tabContent.querySelector('#cp-submit-btn');
                const oldPassword = tabContent.querySelector('#cp-old').value;
                const newPassword = tabContent.querySelector('#cp-new').value;

                btn.disabled = true;
                try {
                    const resp = await changePassword({ oldPassword, newPassword });
                    showToast(resp?.message || 'Password changed successfully!', 'success');
                    e.target.reset();
                } catch (err) {
                    showToast(err.message, 'error');
                } finally {
                    btn.disabled = false;
                }
            });
        } catch (err) {
            showToast(err.message, 'error');
            tabContent.innerHTML = `<div class="notice-banner warning">${escapeHtml(err.message)}</div>`;
        }
    }

    async function hydrateCandidateProfile() {
        try {
            const res = await getMyProfile();
            const profile = res?.data;
            if (profile) {
                state.profile = profile;
                auth.setAvatarUrl(profile.avatarUrl || '');
            }
        } catch {
            // Non-blocking initial profile hydration
        }
    }

    switchTab(state.tab, false);
    if (!auth.getAvatarUrl()) {
        hydrateCandidateProfile();
    }
}

function renderGate(container, title, message, alreadyAuthed = false) {
    container.innerHTML = `
        <div class="container-narrow page-shell">
            <div class="card" style="text-align: center; padding: 48px 24px;">
                <div class="card-icon" style="margin: 0 auto 16px;">${Icons.Shield}</div>
                <h2 style="font-size: 1.65rem; margin-bottom: 10px;">${escapeHtml(title)}</h2>
                <p style="max-width: 500px; margin: 0 auto 24px;">${escapeHtml(message)}</p>
                <div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap;">
                    ${alreadyAuthed ? '' : `<button type="button" class="btn btn-primary" id="gate-signin-btn">Sign In</button>
                    <button type="button" class="btn btn-secondary" id="gate-signup-btn">Create Candidate Account</button>`}
                </div>
            </div>
        </div>
    `;

    container.querySelector('#gate-signin-btn')?.addEventListener('click', () => {
        openAuthModal({ initialMode: 'login', initialPortal: 'candidate', onSuccess: () => renderCandidateView(container) });
    });
    container.querySelector('#gate-signup-btn')?.addEventListener('click', () => {
        openAuthModal({ initialMode: 'signup', initialPortal: 'candidate', onSuccess: () => renderCandidateView(container) });
    });
}

