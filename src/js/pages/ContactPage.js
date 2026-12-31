import { Icons } from '../components/Icons.js';
import { openModal, closeModal } from '../components/Modal.js';
import { showToast } from '../components/Toast.js';
import { escapeHtml } from '../utils/dom.js';

export function renderContactPage(container) {
    const preselectedService = window.__selectedBluewaveService || 'Java + Flutter Full-Stack';
    window.__selectedBluewaveService = null;

    container.innerHTML = `
        <div class="container page-shell">
            <header class="editorial-header">
                <div class="eyebrow-tag">${Icons.Mail} Contact Bluewave</div>
                <h1 class="display-title-sm">Start a Java, Flutter, or AI project.</h1>
                <p class="lead-copy">
                    Share your goals, stack requirements, and timeline. We prepare a structured inquiry brief ready for direct email dispatch.
                </p>
            </header>

            <div class="two-col" style="gap: 28px; align-items: start;">
                <div style="display: flex; flex-direction: column; gap: 20px;">
                    <div style="padding-bottom: 20px; border-bottom: 1px solid var(--border-subtle);">
                        <div class="form-label" style="margin-bottom: 6px;">Direct Studio Email</div>
                        <div style="font-size: 1.15rem; font-weight: 700; color: var(--text-heading);">hello@bluewave.tech</div>
                    </div>

                    <div style="padding-bottom: 20px; border-bottom: 1px solid var(--border-subtle);">
                        <div class="form-label" style="margin-bottom: 6px;">Engagement Options</div>
                        <ul class="clean-check-list">
                            <li>${Icons.CheckCircle} <span>Dedicated Java + Flutter Product Pod</span></li>
                            <li>${Icons.CheckCircle} <span>Fixed-Scope MVP Build (4&ndash;10 weeks)</span></li>
                            <li>${Icons.CheckCircle} <span>RAG Search, AI Assistant &amp; Architecture Review</span></li>
                        </ul>
                    </div>
                </div>

                <div class="card">
                    <h2 style="font-size: 1.3rem; margin-bottom: 16px;">Project Inquiry</h2>
                    <form id="company-contact-form" class="form-grid">
                        <div class="form-group">
                            <label class="form-label" for="contact-name">Your Name *</label>
                            <input id="contact-name" class="input-field" type="text" required placeholder="Aarav Mehta">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="contact-email">Work Email *</label>
                            <input id="contact-email" class="input-field" type="email" required placeholder="aarav@company.com">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="contact-company">Company / Organization</label>
                            <input id="contact-company" class="input-field" type="text" placeholder="Optional">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="contact-service">Service Needed *</label>
                            <select id="contact-service" class="select-field" required>
                                <option value="Java + Flutter Full-Stack" ${preselectedService === 'Java + Flutter Full-Stack' ? 'selected' : ''}>Both: Java + Flutter Full-Stack</option>
                                <option value="Java Backend Engineering" ${preselectedService === 'Java Backend Engineering' ? 'selected' : ''}>Java &amp; Spring Boot Backend</option>
                                <option value="Flutter Cross-Platform App" ${preselectedService === 'Flutter Cross-Platform App' ? 'selected' : ''}>Flutter Mobile / Web App</option>
                                <option value="RAG & AI Chat Assistant" ${preselectedService === 'RAG & AI Chat Assistant' ? 'selected' : ''}>RAG &amp; AI Chat Assistant</option>
                            </select>
                        </div>
                        <div class="form-group full-width">
                            <label class="form-label" for="contact-brief">Project Requirements &amp; Timeline *</label>
                            <textarea id="contact-brief" class="textarea-field" rows="5" required placeholder="Describe your product goals, target platforms, and timeline..."></textarea>
                        </div>
                        <div class="full-width" style="display: flex; justify-content: flex-end;">
                            <button type="submit" class="btn btn-primary">
                                Prepare Inquiry ${Icons.ArrowRight}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;

    container.querySelector('#company-contact-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = container.querySelector('#contact-name').value.trim();
        const email = container.querySelector('#contact-email').value.trim();
        const company = container.querySelector('#contact-company').value.trim() || 'Independent / Direct';
        const service = container.querySelector('#contact-service').value;
        const brief = container.querySelector('#contact-brief').value.trim();

        const formattedBrief =
            `Bluewave Project Inquiry\n` +
            `-------------------------\n` +
            `Name: ${name}\n` +
            `Email: ${email}\n` +
            `Company: ${company}\n` +
            `Service: ${service}\n\n` +
            `Requirements:\n${brief}`;

        const mailtoHref = `mailto:hello@bluewave.tech?subject=${encodeURIComponent(`[Bluewave Inquiry] ${service} — ${name}`)}&body=${encodeURIComponent(formattedBrief)}`;

        openModal({
            title: 'Project Inquiry Ready',
            subtitle: 'Send directly via email or copy your formatted brief.',
            bodyHtml: `
                <div style="display: flex; flex-direction: column; gap: 14px;">
                    <pre style="white-space: pre-wrap; font-family: var(--font-mono); font-size: 0.82rem; padding: 14px; border-radius: var(--radius-md); background: var(--bg-secondary); border: 1px solid var(--border-subtle);">${escapeHtml(formattedBrief)}</pre>
                    <div style="display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-secondary btn-sm" id="copy-inquiry-btn">Copy Brief</button>
                        <a href="${mailtoHref}" class="btn btn-primary btn-sm">Open Email Client ${Icons.ArrowRight}</a>
                    </div>
                </div>
            `,
            onMount(body) {
                body.querySelector('#copy-inquiry-btn')?.addEventListener('click', async () => {
                    try {
                        await navigator.clipboard.writeText(formattedBrief);
                        showToast('Project brief copied to clipboard!', 'success');
                        closeModal();
                    } catch {
                        showToast('Copy failed — please select and copy manually.', 'error');
                    }
                });
            }
        });
    });
}
