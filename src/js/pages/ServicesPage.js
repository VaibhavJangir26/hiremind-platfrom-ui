import { SERVICE_OFFERINGS } from '../data/companyData.js';
import { escapeHtml } from '../utils/dom.js';
import { Icons } from '../components/Icons.js';

export function renderServicesPage(container, { onNavigate }) {
    container.innerHTML = `
        <div class="container page-shell">
            <header class="editorial-header">
                <div class="eyebrow-tag">${Icons.Code} Engineering Services</div>
                <h1 class="display-title-sm">Focused Java, Flutter, and AI engineering pods.</h1>
                <p class="lead-copy">
                    Engage Bluewave for backend modernization, cross-platform Flutter products, or integrated full-stack delivery from architecture to deployment.
                </p>
            </header>

            <div class="editorial-list">
                ${SERVICE_OFFERINGS.map((srv, idx) => `
                    <article class="editorial-row">
                        <div class="editorial-row-meta">
                            <span class="index-num">0${idx + 1}</span>
                            <span class="pill-badge">${escapeHtml(srv.badge)}</span>
                        </div>
                        <div class="editorial-row-body">
                            <h2 style="font-size: 1.45rem; margin-bottom: 8px;">${escapeHtml(srv.title)}</h2>
                            <p style="margin-bottom: 14px; max-width: 68ch;">${escapeHtml(srv.summary)}</p>
                            <ul class="clean-check-list">
                                ${srv.deliverables.map(d => `<li>${Icons.CheckCircle} <span>${escapeHtml(d)}</span></li>`).join('')}
                            </ul>
                        </div>
                        <div class="editorial-row-cta">
                            <button type="button" class="btn btn-secondary btn-sm" data-discuss-service="${escapeHtml(srv.key)}">
                                Discuss Scope ${Icons.ArrowRight}
                            </button>
                        </div>
                    </article>
                `).join('')}
            </div>

            <div class="cta-strip">
                <div>
                    <h3 style="font-size: 1.35rem; margin-bottom: 4px;">Need a combined Java + Flutter team?</h3>
                    <p style="font-size: 0.92rem;">Tell us your timeline and target architecture to get a scoped plan.</p>
                </div>
                <button type="button" class="btn btn-primary" id="services-contact-btn">
                    Contact Engineering ${Icons.ArrowRight}
                </button>
            </div>
        </div>
    `;

    container.querySelectorAll('[data-discuss-service]').forEach(btn => {
        btn.addEventListener('click', () => {
            window.__selectedBluewaveService = btn.dataset.discussService;
            onNavigate('contact');
        });
    });

    container.querySelector('#services-contact-btn')?.addEventListener('click', () => onNavigate('contact'));
}
