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

            <div class="footer-bottom">
                <span>&copy; 2027 Bluewave Technologies. All rights reserved.</span>
                <div style="display: flex; gap: 18px; flex-wrap: wrap;">
                    <button type="button" class="footer-link" data-legal-doc="privacy">Privacy Policy</button>
                    <button type="button" class="footer-link" data-legal-doc="terms">Terms &amp; Conditions</button>
                    <button type="button" class="footer-link" data-footer-route="contact">Contact</button>
                </div>
            </div>
        </div>

        <div class="footer-mega-brand" aria-hidden="true">
            <img src="./assets/logo.png" alt="" class="footer-mega-logo">
            <span class="footer-mega-text">Bluewave Technologies</span>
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
