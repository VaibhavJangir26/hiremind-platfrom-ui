import { auth } from './utils/auth.js';
import { getMyProfile } from './api.js';
import { initDrawerShell, renderNavbar, renderFooter } from './components/Navbar.js';
import { renderLandingPage } from './pages/LandingPage.js';
import { renderServicesPage } from './pages/ServicesPage.js';
import { renderWorkPage } from './pages/WorkPage.js';
import { renderAboutPage } from './pages/AboutPage.js';
import { renderContactPage } from './pages/ContactPage.js';
import { renderCandidateView } from './pages/CandidateView.js';
import { renderRecruiterView } from './pages/RecruiterView.js';
import { renderJobDetailPage } from './pages/JobDetailPage.js';
import { renderJobApplicantsPage } from './pages/JobApplicantsPage.js';
import { renderScreeningHistoryPage } from './pages/ScreeningHistoryPage.js';

const STATIC_ROUTES = new Set([
    'landing',
    'services',
    'work',
    'about',
    'contact',
    'candidate',
    'recruiter'
]);

document.addEventListener('DOMContentLoaded', () => {
    const mainContainer = document.getElementById('main-container');
    initDrawerShell();

    let currentRoute = parseHash();
    let activeDashboardTab = 'jobs';

    function parseTarget(routeInput) {
        const raw = String(routeInput || '').replace(/^#/, '').trim();

        const screeningHistoryMatch = raw.match(/^recruiter\/job\/([^/]+)\/screening-history$/);
        if (screeningHistoryMatch) {
            const jobId = decodeURIComponent(screeningHistoryMatch[1]).trim();
            if (jobId) {
                return {
                    name: 'screening-history',
                    param: jobId,
                    hash: `recruiter/job/${encodeURIComponent(jobId)}/screening-history`
                };
            }
        }

        const applicantsMatch = raw.match(/^recruiter\/job\/([^/]+)\/applicants$/);
        if (applicantsMatch) {
            const jobId = decodeURIComponent(applicantsMatch[1]).trim();
            if (jobId) {
                return {
                    name: 'applicants',
                    param: jobId,
                    hash: `recruiter/job/${encodeURIComponent(jobId)}/applicants`
                };
            }
        }

        if (raw.startsWith('job/')) {
            const jobId = decodeURIComponent(raw.slice(4)).trim();
            if (jobId) {
                return { name: 'job', param: jobId, hash: `job/${encodeURIComponent(jobId)}` };
            }
        }

        const name = STATIC_ROUTES.has(raw) ? raw : 'landing';
        return { name, param: null, hash: name };
    }

    function parseHash() {
        return parseTarget(window.location.hash);
    }

    function resolveAuthorizedRoute(parsed) {
        if (!auth.isAuthenticated()) return parsed;

        const isRecruiterRoute = parsed.name === 'recruiter' || parsed.name === 'applicants' || parsed.name === 'screening-history';
        if (isRecruiterRoute && !auth.isRecruiter() && auth.isCandidate()) {
            return { name: 'candidate', param: null, hash: 'candidate' };
        }
        if (parsed.name === 'candidate' && !auth.isCandidate() && auth.isRecruiter()) {
            return { name: 'recruiter', param: null, hash: 'recruiter' };
        }
        return parsed;
    }

    function computeIsDashboardMode(routeName) {
        if (!auth.isAuthenticated()) return false;
        if (routeName === 'candidate' && auth.isCandidate()) return true;
        if ((routeName === 'recruiter' || routeName === 'applicants' || routeName === 'screening-history') && auth.isRecruiter()) return true;
        return false;
    }

    function handleDashboardTabSelect(nextTab) {
        activeDashboardTab = nextTab;
        if (currentRoute.name === 'applicants' || currentRoute.name === 'screening-history') {
            window.__recruiterPreselect = { tab: nextTab };
            navigate('recruiter');
            return;
        }
        if (window.__switchDashboardTab) {
            window.__switchDashboardTab(nextTab);
            renderShell();
        } else {
            renderShell();
            renderCurrentPage();
        }
    }

    function navigate(routeInput, updateHash = true) {
        const parsed = parseTarget(routeInput);
        const target = resolveAuthorizedRoute(parsed);
        const changedRoute = target.name !== currentRoute.name;
        currentRoute = target;

        if (changedRoute) {
            activeDashboardTab = window.__recruiterPreselect?.tab || 'jobs';
        }

        if ((updateHash || target.hash !== parsed.hash) && window.location.hash !== `#${target.hash}`) {
            window.location.hash = target.hash;
        }
        renderShell();
        renderCurrentPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function renderShell() {
        const isDashboardMode = computeIsDashboardMode(currentRoute.name);
        renderNavbar({
            activeRoute: currentRoute.name,
            isDashboardMode,
            activeDashboardTab,
            onNavigate: navigate,
            onDashboardTabSelect: handleDashboardTabSelect
        });
        renderFooter(navigate, { hidden: isDashboardMode });
    }

    function renderCurrentPage() {
        if (!mainContainer) return;
        window.__switchDashboardTab = null;

        const resolved = resolveAuthorizedRoute(currentRoute);
        if (resolved.hash !== currentRoute.hash) {
            currentRoute = resolved;
            window.location.hash = resolved.hash;
        }

        const onTabSync = (tab) => {
            activeDashboardTab = tab;
            renderShell();
        };

        switch (currentRoute.name) {
            case 'services':
                renderServicesPage(mainContainer, { onNavigate: navigate });
                break;
            case 'work':
                renderWorkPage(mainContainer, { onNavigate: navigate });
                break;
            case 'about':
                renderAboutPage(mainContainer, { onNavigate: navigate });
                break;
            case 'contact':
                renderContactPage(mainContainer, { onNavigate: navigate });
                break;
            case 'job':
                renderJobDetailPage(mainContainer, currentRoute.param, { onNavigate: navigate });
                break;
            case 'applicants':
                renderJobApplicantsPage(mainContainer, currentRoute.param, { onNavigate: navigate });
                break;
            case 'screening-history':
                renderScreeningHistoryPage(mainContainer, currentRoute.param, { onNavigate: navigate });
                break;
            case 'candidate':
                renderCandidateView(mainContainer, {
                    onNavigate: navigate,
                    initialTab: activeDashboardTab,
                    onTabSync
                });
                break;
            case 'recruiter':
                renderRecruiterView(mainContainer, {
                    onNavigate: navigate,
                    initialTab: activeDashboardTab,
                    onTabSync
                });
                break;
            default:
                renderLandingPage(mainContainer, { onNavigate: navigate });
                break;
        }
    }

    window.addEventListener('hashchange', () => {
        const parsed = parseHash();
        const target = resolveAuthorizedRoute(parsed);
        if (target.hash === currentRoute.hash) {
            return;
        }
        if (target.name !== currentRoute.name) {
            activeDashboardTab = window.__recruiterPreselect?.tab || 'jobs';
        }
        currentRoute = target;
        if (target.hash !== parsed.hash) {
            window.location.hash = target.hash;
        }
        renderShell();
        renderCurrentPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    auth.subscribe(() => {
        currentRoute = resolveAuthorizedRoute(currentRoute);
        activeDashboardTab = 'jobs';
        renderShell();
        renderCurrentPage();
        hydrateAvatarIfNeeded();
    });

    async function hydrateAvatarIfNeeded() {
        if (!auth.isAuthenticated() || auth.getAvatarUrl()) return;
        try {
            const res = await getMyProfile();
            if (res?.data?.avatarUrl) {
                auth.setAvatarUrl(res.data.avatarUrl);
            }
        } catch {
            // Non-blocking background hydration
        }
    }

    currentRoute = resolveAuthorizedRoute(currentRoute);
    renderShell();
    renderCurrentPage();
    hydrateAvatarIfNeeded();
});
