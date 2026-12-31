import { ENGINEERING_PRINCIPLES } from '../data/companyData.js';
import { escapeHtml } from '../utils/dom.js';
import { Icons } from '../components/Icons.js';

export function renderAboutPage(container, { onNavigate }) {
    container.innerHTML = `
        <div class="container page-shell">
            <header class="editorial-header">
                <div class="eyebrow-tag">${Icons.Building} About Bluewave</div>
                <h1 class="display-title-sm">A compact engineering studio built around craft and clarity.</h1>
                <p class="lead-copy">
                    Bluewave Technologies partners with founders and product teams to design, build, and scale reliable Java backends,
                    Flutter mobile experiences, and retrieval-grounded AI systems.
                </p>
            </header>

            <section class="editorial-split" style="margin-bottom: 40px;">
                <div class="editorial-split-block">
                    <h2 style="font-size: 1.35rem; margin-bottom: 10px;">How we operate</h2>
                    <p style="margin-bottom: 12px;">
                        We avoid bloated handoffs and disposable prototypes. Small senior pods own the entire lifecycle — domain modeling,
                        database migrations, API security, Flutter client delivery, and automated testing.
                    </p>
                    <p>
                        Whether strengthening an existing Spring Boot core or shipping a greenfield mobile + AI platform, our standard stays constant:
                        clean codebases that your internal team is confident owning long-term.
                    </p>
                </div>

                <div class="card">
                    <h3 style="font-size: 1.15rem; margin-bottom: 14px;">Core Capabilities</h3>
                    <ul class="clean-check-list">
                        <li>${Icons.Server} <span>Java 21, Spring Boot, JPA, Liquibase, PostgreSQL &amp; Redis</span></li>
                        <li>${Icons.Code} <span>Flutter cross-platform apps for iOS, Android, and Web</span></li>
                        <li>${Icons.Sparkles} <span>Spring AI, pgvector, Hybrid RRF search &amp; LLM screening</span></li>
                        <li>${Icons.Shield} <span>JWT authentication, RBAC boundaries &amp; production observability</span></li>
                    </ul>
                </div>
            </section>

            <section style="margin-bottom: 40px;">
                <h2 style="font-size: 1.45rem; margin-bottom: 18px;">Engineering Principles</h2>
                <div class="editorial-list">
                    ${ENGINEERING_PRINCIPLES.map((p, idx) => `
                        <div class="editorial-row">
                            <div class="editorial-row-meta">
                                <span class="index-num">0${idx + 1}</span>
                            </div>
                            <div class="editorial-row-body">
                                <h3 style="font-size: 1.15rem; margin-bottom: 6px;">${escapeHtml(p.title)}</h3>
                                <p>${escapeHtml(p.detail)}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </section>

            <div class="cta-strip">
                <div>
                    <h3 style="font-size: 1.35rem; margin-bottom: 4px;">Want to build with us or join our team?</h3>
                    <p style="font-size: 0.92rem;">Explore active engineering openings or reach out directly about a project.</p>
                </div>
                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-secondary" id="about-careers-btn">
                        ${Icons.Briefcase} View Careers
                    </button>
                    <button type="button" class="btn btn-primary" id="about-contact-btn">
                        Contact Us ${Icons.ArrowRight}
                    </button>
                </div>
            </div>
        </div>
    `;

    container.querySelector('#about-careers-btn')?.addEventListener('click', () => onNavigate('candidate'));
    container.querySelector('#about-contact-btn')?.addEventListener('click', () => onNavigate('contact'));
}
