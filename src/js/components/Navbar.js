import { auth } from '../utils/auth.js';
import { escapeHtml, getInitials } from '../utils/dom.js';
import { logout } from '../api.js';
import { Icons } from './Icons.js';
import { openAuthModal } from './AuthModal.js';
import { openLegalModal } from './LegalModal.js';
import { showToast } from './Toast.js';

const DRAWER_STATE_KEY = 'bluewave_drawer_collapsed';

function isDesktop() {
    return window.matchMedia('(min-width: 960px)').matches;
}

export function initDrawerShell() {
    const appEl = document.getElementById('app');
    const scrim = document.getElementById('drawer-scrim');
    if (!appEl) return;

    // Ensure desktop sidebar always stays open without collapsed state
    appEl.classList.remove('drawer-collapsed');
    localStorage.removeItem(DRAWER_STATE_KEY);

    scrim?.addEventListener('click', () => {
        appEl.classList.remove('drawer-mobile-open');
    });

    window.addEventListener('resize', () => {
        if (isDesktop()) {
            appEl.classList.remove('drawer-mobile-open');
        }
    });
}

export function toggleDrawer() {
    const appEl = document.getElementById('app');
    if (!appEl || isDesktop()) return;
    appEl.classList.toggle('drawer-mobile-open');
}

export function closeMobileDrawer() {
    document.getElementById('app')?.classList.remove('drawer-mobile-open');
}

export function closeAnyDrawer() {
    const appEl = document.getElementById('app');
    if (!appEl) return;
    if (isDesktop()) {
        appEl.classList.add('drawer-collapsed');
        localStorage.setItem(DRAWER_STATE_KEY, 'true');
    } else {
        appEl.classList.remove('drawer-mobile-open');
    }
}

function getPageLabel(routeName, activeDashboardTab) {
    if (routeName === 'candidate') {
        const map = { jobs: 'Open Roles', applications: 'My Applications', profile: 'My Profile' };
        return `Candidate Portal / ${map[activeDashboardTab] || 'Open Roles'}`;
    }
    if (routeName === 'recruiter') {
        const map = { jobs: 'My Jobs', ats: 'AI ATS Screening', copilot: 'AI Co-Pilot' };
        return `Recruiter Hub / ${map[activeDashboardTab] || 'My Jobs'}`;
    }
    if (routeName === 'applicants') {
        return 'Recruiter Hub / Applicants Pipeline';
    }
    if (routeName === 'screening-history') {
        return 'Recruiter Hub / ATS Screening History';
    }
    const map = {
        landing: 'Overview',
        services: 'Engineering Services',
        work: 'Selected Work',
        about: 'About Bluewave',
        contact: 'Contact Us',
        job: 'Role Specification'
    };
    return map[routeName] || 'Overview';
}

/**
 * Renders:
 * - Public pages: Clean full-width Top Navigation Bar (+ mobile slide-over drawer < 960px)
 * - Candidate/Recruiter Dashboards: Open/closable Left Workspace Drawer + minimal Top Bar
 */
export function renderNavbar({
    activeRoute,
    isDashboardMode = false,
    activeDashboardTab = 'jobs',
    onNavigate,
    onDashboardTabSelect
}) {
    const appEl = document.getElementById('app');
    if (appEl) {
        appEl.classList.toggle('has-dashboard-drawer', isDashboardMode);
    }

    renderDrawer({ activeRoute, isDashboardMode, activeDashboardTab, onNavigate, onDashboardTabSelect });
    renderTopBar({ activeRoute, isDashboardMode, activeDashboardTab, onNavigate });
}

function getPublicNavLinks() {
    const isAuthed = auth.isAuthenticated();
    const isRecruiter = auth.isRecruiter();
    const isCandidate = auth.isCandidate();

    const links = [
        { route: 'landing', label: 'Overview', icon: Icons.Home },
        { route: 'services', label: 'Services', icon: Icons.Code },
        { route: 'work', label: 'Selected Work', icon: Icons.Grid },
        { route: 'about', label: 'About Us', icon: Icons.Building },
        { route: 'contact', label: 'Contact', icon: Icons.Mail }
    ];

    if (!isAuthed || isCandidate) {
        links.push({
            route: 'candidate',
            label: isAuthed ? 'Candidate Portal' : 'Careers',
            icon: Icons.Briefcase,
            matchRoutes: ['candidate', 'job']
        });
    }
    if (isAuthed && isRecruiter) {
        links.push({
            route: 'recruiter',
            label: 'Recruiter Hub',
            icon: Icons.Layers,
            matchRoutes: ['recruiter', 'applicants', 'screening-history', 'job']
        });
    }
    return links;
}

function renderDrawer({ activeRoute, isDashboardMode, activeDashboardTab, onNavigate, onDashboardTabSelect }) {
    const drawer = document.getElementById('drawer-root');
    if (!drawer) return;

    const isAuthed = auth.isAuthenticated();
    const isRecruiter = auth.isRecruiter();
    const isCandidate = auth.isCandidate();
    const username = auth.getUsername() || 'Guest';
    const avatarUrl = auth.getAvatarUrl();
    const avatarHtml = avatarUrl
        ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(username)}">`
        : escapeHtml(getInitials(username));
    const roleLabel = isRecruiter ? 'Recruiter' : (isCandidate ? 'Candidate' : 'Visitor');

    let navHtml = '';

    if (isDashboardMode) {
        const dashboardItems = isRecruiter
            ? [
                { tab: 'jobs', label: 'My Jobs', icon: Icons.Briefcase },
                { tab: 'ats', label: 'AI ATS Screening', icon: Icons.Search },
                { tab: 'copilot', label: 'AI Co-Pilot', icon: Icons.Chat }
            ]
            : [
                { tab: 'jobs', label: 'Open Roles', icon: Icons.Briefcase },
                { tab: 'applications', label: 'My Applications', icon: Icons.FileText },
                { tab: 'profile', label: 'My Profile', icon: Icons.User }
            ];

        navHtml = `
            <div class="drawer-group">
                <div class="drawer-section-title drawer-label">${isRecruiter ? 'Recruiter Workspace' : 'Candidate Workspace'}</div>
                ${dashboardItems.map(item => {
                    const isActive = activeRoute !== 'applicants' && activeDashboardTab === item.tab;
                    return `
                        <button type="button"
                            class="drawer-item ${isActive ? 'active' : ''}"
                            data-dash-tab="${item.tab}"
                            title="${escapeHtml(item.label)}">
                            <span class="drawer-item-icon">${item.icon}</span>
                            <span class="drawer-label">${escapeHtml(item.label)}</span>
                        </button>
                    `;
                }).join('')}
            </div>

            <div class="drawer-divider"></div>

            <div class="drawer-group">
                <div class="drawer-section-title drawer-label">Company</div>
                <button type="button" class="drawer-item" data-drawer-route="landing" title="Back to Website">
                    <span class="drawer-item-icon">${Icons.ArrowLeft}</span>
                    <span class="drawer-label">Back to Website</span>
                </button>
                <button type="button" class="drawer-item" data-drawer-route="services" title="Services">
                    <span class="drawer-item-icon">${Icons.Code}</span>
                    <span class="drawer-label">Services</span>
                </button>
                <button type="button" class="drawer-item" data-drawer-route="contact" title="Contact">
                    <span class="drawer-item-icon">${Icons.Mail}</span>
                    <span class="drawer-label">Contact</span>
                </button>
            </div>
        `;
    } else {
        const publicLinks = getPublicNavLinks();
        navHtml = `
            <div class="drawer-group">
                <div class="drawer-section-title drawer-label">Navigation</div>
                ${publicLinks.map(item => {
                    const isActive = item.route === activeRoute || (item.matchRoutes && item.matchRoutes.includes(activeRoute));
                    return `
                        <button type="button"
                            class="drawer-item ${isActive ? 'active' : ''}"
                            data-drawer-route="${item.route}"
                            title="${escapeHtml(item.label)}">
                            <span class="drawer-item-icon">${item.icon}</span>
                            <span class="drawer-label">${escapeHtml(item.label)}</span>
                        </button>
                    `;
                }).join('')}
                ${!isAuthed ? `
                    <button type="button" class="drawer-item" id="drawer-recruiter-login" title="Recruiter Login">
                        <span class="drawer-item-icon">${Icons.Lock}</span>
                        <span class="drawer-label">Recruiter Login</span>
                    </button>
                ` : ''}
            </div>
        `;
    }

    drawer.innerHTML = `
        <div class="drawer-header">
            <button type="button" class="brand" id="drawer-brand-btn" title="Bluewave Technologies Home">
                <span class="brand-icon">${Icons.Logo}</span>
                <span class="drawer-label brand-text" style="font-size: 0.96rem;">Bluewave Technologies</span>
            </button>
        </div>

        <div class="drawer-scroll">
            ${navHtml}
        </div>

        <div class="drawer-footer">
            ${isAuthed ? `
                <div class="drawer-user-row">
                    <span class="user-avatar-mini">${avatarHtml}</span>
                    <div class="drawer-label" style="min-width: 0; flex: 1;">
                        <div class="drawer-user-name">${escapeHtml(username)}</div>
                        <div class="drawer-user-role">${escapeHtml(roleLabel)}</div>
                    </div>
                </div>
                <button type="button" class="drawer-item" id="drawer-logout-btn" title="Sign Out">
                    <span class="drawer-item-icon">${Icons.LogOut}</span>
                    <span class="drawer-label">Sign Out</span>
                </button>
            ` : `
                <button type="button" class="drawer-item" id="drawer-signin-btn" title="Sign In">
                    <span class="drawer-item-icon">${Icons.LogIn}</span>
                    <span class="drawer-label">Sign In</span>
                </button>
            `}
        </div>
    `;

    drawer.querySelector('#drawer-brand-btn')?.addEventListener('click', () => {
        closeMobileDrawer();
        onNavigate('landing');
    });

    drawer.querySelectorAll('[data-drawer-route]').forEach(btn => {
        btn.addEventListener('click', () => {
            closeMobileDrawer();
            onNavigate(btn.dataset.drawerRoute);
        });
    });

    drawer.querySelectorAll('[data-dash-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            closeMobileDrawer();
            onDashboardTabSelect?.(btn.dataset.dashTab);
        });
    });

    drawer.querySelector('#drawer-signin-btn')?.addEventListener('click', () => {
        closeMobileDrawer();
        openAuthModal({
            initialMode: 'login',
            initialPortal: 'candidate',
            onSuccess: () => onNavigate(auth.isRecruiter() ? 'recruiter' : 'candidate')
        });
    });

    drawer.querySelector('#drawer-recruiter-login')?.addEventListener('click', () => {
        closeMobileDrawer();
        openAuthModal({
            initialMode: 'login',
            initialPortal: 'recruiter',
            onSuccess: () => onNavigate(auth.isRecruiter() ? 'recruiter' : 'candidate')
        });
    });

    drawer.querySelector('#drawer-logout-btn')?.addEventListener('click', async () => {
        closeMobileDrawer();
        await logout();
        showToast('Signed out cleanly.', 'info');
        onNavigate('landing');
    });
}

function renderTopBar({ activeRoute, isDashboardMode, activeDashboardTab, onNavigate }) {
    const root = document.getElementById('navbar-root');
    if (!root) return;

    const isAuthed = auth.isAuthenticated();
    const username = auth.getUsername() || 'User';
    const avatarUrl = auth.getAvatarUrl();
    const avatarHtml = avatarUrl
        ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(username)}">`
        : escapeHtml(getInitials(username));
    const roleLabel = auth.isRecruiter() ? 'Recruiter' : (auth.isCandidate() ? 'Candidate' : 'Member');
    const publicLinks = getPublicNavLinks();

    root.innerHTML = `
        <nav class="navbar">
            <div class="navbar-left">
                <button type="button" class="icon-btn" id="nav-drawer-toggle" aria-label="Toggle navigation drawer" title="Toggle sidebar">
                    <span class="toggle-desktop-icon">${Icons.Sidebar}</span>
                    <span class="toggle-mobile-icon">${Icons.Menu}</span>
                </button>

                <button type="button" class="brand navbar-public-brand" id="nav-brand-btn">
                    <span class="brand-icon">${Icons.Logo}</span>
                    <span class="brand-text">Bluewave Technologies</span>
                </button>

                <div class="navbar-context">
                    <span class="navbar-mobile-brand">Bluewave Technologies</span>
                    <span class="navbar-divider" aria-hidden="true">/</span>
                    <span class="navbar-page-title">${escapeHtml(getPageLabel(activeRoute, activeDashboardTab))}</span>
                </div>
            </div>

            <div class="nav-links" aria-label="Primary">
                ${publicLinks.map(item => {
                    const isActive = item.route === activeRoute || (item.matchRoutes && item.matchRoutes.includes(activeRoute));
                    return `
                        <button type="button" class="nav-item ${isActive ? 'active' : ''}" data-nav-route="${item.route}">
                            ${escapeHtml(item.label)}
                        </button>
                    `;
                }).join('')}
            </div>

            <div class="nav-actions">
                ${isAuthed ? `
                    <div class="user-chip" title="Signed in as ${escapeHtml(username)} (${escapeHtml(roleLabel)})">
                        <span class="user-avatar-mini">${avatarHtml}</span>
                        <span class="user-chip-name"><strong>${escapeHtml(username)}</strong></span>
                        <span class="pill-badge">${escapeHtml(roleLabel)}</span>
                    </div>
                    <button type="button" class="btn btn-secondary btn-xs" id="nav-logout-btn">
                        ${Icons.LogOut} <span class="hide-xs">Sign Out</span>
                    </button>
                ` : `
                    <button type="button" class="btn btn-ghost btn-sm" id="nav-signin-btn">Sign In</button>
                    <button type="button" class="btn btn-primary btn-sm" id="nav-signup-btn">Get Started</button>
                `}
            </div>
        </nav>
    `;

    root.querySelector('#nav-drawer-toggle')?.addEventListener('click', toggleDrawer);
    root.querySelector('#nav-brand-btn')?.addEventListener('click', () => onNavigate('landing'));

    root.querySelectorAll('[data-nav-route]').forEach(btn => {
        btn.addEventListener('click', () => onNavigate(btn.dataset.navRoute));
    });

    root.querySelector('#nav-signin-btn')?.addEventListener('click', () => {
        openAuthModal({
            initialMode: 'login',
            initialPortal: 'candidate',
            onSuccess: () => onNavigate(auth.isRecruiter() ? 'recruiter' : 'candidate')
        });
    });

    root.querySelector('#nav-signup-btn')?.addEventListener('click', () => {
        openAuthModal({
            initialMode: 'signup',
            initialPortal: 'candidate',
            onSuccess: () => onNavigate('candidate')
        });
    });

    root.querySelector('#nav-logout-btn')?.addEventListener('click', async () => {
        await logout();
        showToast('Signed out cleanly.', 'info');
        onNavigate('landing');
    });
}

export function renderFooter(onNavigate, { hidden = false } = {}) {
    const footer = document.getElementById('footer-root');
    if (!footer) return;

    if (hidden) {
        footer.innerHTML = '';
        footer.classList.add('hidden');
        return;
    }

    footer.classList.remove('hidden');

    const isAuthed = auth.isAuthenticated();
    const isRecruiter = auth.isRecruiter();

    footer.innerHTML = `
        <div class="container">
            <div class="footer-grid">
                <div>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                        <span class="brand-icon">${Icons.Logo}</span>
                        <span class="brand-text">Bluewave Technologies</span>
                    </div>
                    <p style="font-size: 0.88rem; max-width: 300px; margin-bottom: 12px;">
                        Software engineering studio delivering production Java backends, Flutter mobile apps, and custom RAG AI assistants.
                    </p>
                    <div style="font-size: 0.82rem;" class="text-secondary">
                        <div>hello@bluewave.tech</div>
                    </div>
                </div>

                <div>
                    <h4 class="footer-col-title">Company</h4>
                    <div class="footer-link-list">
                        <button type="button" class="footer-link" data-footer-route="landing">Overview</button>
                        <button type="button" class="footer-link" data-footer-route="services">Services</button>
                        <button type="button" class="footer-link" data-footer-route="work">Selected Work</button>
                        <button type="button" class="footer-link" data-footer-route="about">About Us</button>
                        <button type="button" class="footer-link" data-footer-route="contact">Contact Us</button>
                    </div>
                </div>

                <div>
                    <h4 class="footer-col-title">Flagship Builds</h4>
                    <div class="footer-link-list">
                        <button type="button" class="footer-link" data-footer-route="work">ApexBank</button>
                        <button type="button" class="footer-link" data-footer-route="work">BookForge</button>
                        <button type="button" class="footer-link" data-footer-route="work">NutriVision-AI</button>
                        <button type="button" class="footer-link" data-footer-route="work">Enterprise RAG</button>
                    </div>
                </div>

                <div>
                    <h4 class="footer-col-title">Portals &amp; Legal</h4>
                    <div class="footer-link-list">
                        ${(!isAuthed || !isRecruiter) ? `<button type="button" class="footer-link" data-footer-route="candidate">Candidate Portal</button>` : ''}
                        ${isRecruiter
                            ? `<button type="button" class="footer-link" data-footer-route="recruiter">Recruiter Hub</button>`
                            : (!isAuthed ? `<button type="button" class="footer-link" id="footer-recruiter-login">Recruiter Login</button>` : '')}
                        <button type="button" class="footer-link" data-legal-doc="privacy">Privacy Policy</button>
                        <button type="button" class="footer-link" data-legal-doc="terms">Terms &amp; Conditions</button>
                    </div>
                </div>
            </div>

            <div class="footer-brand-band">
                <div class="footer-mega-brand">
                    <img src="./assets/logo.png" alt="Bluewave Technologies" class="footer-mega-logo">
                    <span class="footer-mega-text">Bluewave Technologies</span>
                </div>

                <p class="footer-tagline">Build smarter with Bluewave Technologies.</p>

                <div class="footer-meta-row">
                    <div class="footer-meta-left">
                        <div class="footer-meta-links">
                            <button type="button" class="footer-link" data-footer-route="services">Services</button>
                            <button type="button" class="footer-link" data-footer-route="about">About Us</button>
                            <button type="button" class="footer-link" data-legal-doc="terms">Terms &amp; Conditions</button>
                            <button type="button" class="footer-link" data-legal-doc="privacy">Privacy Policy</button>
                            <button type="button" class="footer-link" data-footer-route="contact">Contact</button>
                        </div>
                        <div class="footer-copyright">Copyright 2026 &copy; Bluewave Technologies</div>
                    </div>

                    <div class="footer-social-list" aria-label="Social links">
                        <a href="https://x.com" target="_blank" rel="noopener noreferrer" class="footer-social-btn" aria-label="X (Twitter)" title="X">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                        </a>
                        <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" class="footer-social-btn" aria-label="LinkedIn" title="LinkedIn">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>
                        </a>
                        <a href="https://github.com" target="_blank" rel="noopener noreferrer" class="footer-social-btn" aria-label="GitHub" title="GitHub">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z"/></svg>
                        </a>
                        <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" class="footer-social-btn" aria-label="YouTube" title="YouTube">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>
                        </a>
                        <a href="mailto:hello@bluewave.tech" class="footer-social-btn" aria-label="Email Bluewave Technologies" title="Email">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    `;

    footer.querySelector('#footer-recruiter-login')?.addEventListener('click', () => {
        openAuthModal({
            initialMode: 'login',
            initialPortal: 'recruiter',
            onSuccess: () => onNavigate(auth.isRecruiter() ? 'recruiter' : 'candidate')
        });
    });

    footer.querySelectorAll('[data-footer-route]').forEach(btn => {
        btn.addEventListener('click', () => onNavigate(btn.dataset.footerRoute));
    });

    footer.querySelectorAll('[data-legal-doc]').forEach(btn => {
        btn.addEventListener('click', () => openLegalModal(btn.dataset.legalDoc));
    });
}
