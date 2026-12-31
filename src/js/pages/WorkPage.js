import { FLAGSHIP_BUILDS } from '../data/companyData.js';
import { escapeHtml } from '../utils/dom.js';
import { Icons } from '../components/Icons.js';

export function renderWorkPage(container, { onNavigate }) {
    container.innerHTML = `
        <div class="container page-shell">
            <header class="editorial-header">
                <div class="eyebrow-tag">${Icons.Grid} Selected Work</div>
                <h1 class="display-title-sm">Systems engineered and shipped into production.</h1>
                <p class="lead-copy">
                    From core banking ledgers and multi-venue booking platforms to AI nutrition apps and enterprise RAG search.
                </p>
            </header>

            <div class="two-col" style="gap: 20px;">
                ${FLAGSHIP_BUILDS.map(item => `
                    <article class="card" style="display: flex; flex-direction: column; gap: 14px; height: 100%;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
                            <span class="pill-badge highlight">${escapeHtml(item.category)}</span>
                        </div>
                        <h2 style="font-size: 1.45rem;">${escapeHtml(item.name)}</h2>
                        <p style="font-size: 0.94rem; flex: 1;">${escapeHtml(item.summary)}</p>
                        <div style="font-size: 0.82rem; color: var(--text-heading); font-weight: 600;">
                            ${escapeHtml(item.stack)}
                        </div>
                        <ul class="clean-check-list" style="padding-top: 12px; border-top: 1px solid var(--border-subtle);">
                            ${item.highlights.map(h => `<li>${Icons.CheckCircle} <span>${escapeHtml(h)}</span></li>`).join('')}
                        </ul>
                    </article>
                `).join('')}
            </div>

            <div class="cta-strip" style="margin-top: 32px;">
                <div>
                    <h3 style="font-size: 1.35rem; margin-bottom: 4px;">Planning a product in fintech, booking, or AI?</h3>
                    <p style="font-size: 0.92rem;">Let&rsquo;s walk through how Bluewave would structure and deliver it.</p>
                </div>
                <button type="button" class="btn btn-primary" id="work-contact-btn">
                    Start a Conversation ${Icons.ArrowRight}
                </button>
            </div>
        </div>
    `;

    container.querySelector('#work-contact-btn')?.addEventListener('click', () => onNavigate('contact'));
}
