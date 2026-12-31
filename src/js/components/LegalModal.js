import { openModal, closeModal } from './Modal.js';

const LEGAL_DOCS = {
    privacy: {
        title: 'Privacy Policy — Bluewave Technologies',
        subtitle: 'Effective Date: November 25, 2026',
        html: `
            <div style="display: flex; flex-direction: column; gap: 14px; font-size: 0.9rem; line-height: 1.65;">
                <p>
                    <strong>1. Overview:</strong> Bluewave Technologies ("Bluewave", "we", "our") respects your privacy across our
                    software engineering services website, Candidate Careers Portal, and Recruiter Hub.
                </p>
                <p>
                    <strong>2. Data We Collect:</strong>
                    When you register as a candidate, we store your account credentials (hashed), profile details (name, phone, address,
                    gender, date of birth, avatar), uploaded resume documents, and job application records. When you submit a project
                    inquiry, we process your contact details and project brief solely to respond to your request.
                </p>
                <p>
                    <strong>3. AI Screening &amp; Vector Indexing:</strong>
                    Candidate resumes and recruiter queries may be processed through Bluewave's PostgreSQL <code>pgvector</code> search
                    and Gemini evaluation pipelines strictly for job-matching and recruitment decision support.
                </p>
                <p>
                    <strong>4. Security &amp; Retention:</strong>
                    Authentication sessions use signed JWT tokens backed by stateful Redis session revocation. We do not sell candidate
                    or client data to third parties.
                </p>
                <p>
                    <strong>5. Your Rights &amp; Contact:</strong>
                    You may update your profile details anytime via your Candidate Dashboard or contact
                    <strong>privacy@bluewave.tech</strong> for account or data inquiries.
                </p>
            </div>
        `
    },
    terms: {
        title: 'Terms & Conditions — Bluewave Technologies',
        subtitle: 'Effective Date: November 25, 2026',
        html: `
            <div style="display: flex; flex-direction: column; gap: 14px; font-size: 0.9rem; line-height: 1.65;">
                <p>
                    <strong>1. Acceptance of Terms:</strong> By accessing Bluewave's website, engineering service inquiries, or
                    careers portals, you agree to comply with these Terms &amp; Conditions.
                </p>
                <p>
                    <strong>2. Engineering Services Scope:</strong> Bluewave delivers custom software projects in Java, Flutter,
                    and Enterprise RAG/AI systems under separate Master Services Agreements (MSA) and Statements of Work (SOW).
                    Product showcases including <strong>ApexBank</strong>, <strong>BookForge</strong>, and <strong>NutriVision-AI</strong>
                    represent Bluewave's domain engineering capabilities.
                </p>
                <p>
                    <strong>3. Candidate Portal Usage:</strong> Applicants must submit accurate personal details and authentic resumes.
                    Duplicate applications for the same role or unauthorized scraping/automation are prohibited.
                </p>
                <p>
                    <strong>4. Intellectual Property:</strong> All Bluewave branding, UI assets, source code, and proprietary platform
                    designs remain the intellectual property of Bluewave Technologies unless explicitly assigned under a client contract.
                </p>
                <p>
                    <strong>5. Limitation of Liability:</strong> Services and portal access are provided on an "as-available" basis.
                    For legal notices, reach out to <strong>legal@bluewave.tech</strong>.
                </p>
            </div>
        `
    }
};

export function openLegalModal(docKey = 'privacy') {
    const doc = LEGAL_DOCS[docKey] || LEGAL_DOCS.privacy;
    openModal({
        title: doc.title,
        subtitle: doc.subtitle,
        large: true,
        bodyHtml: `
            ${doc.html}
            <div style="display: flex; justify-content: flex-end; margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--border-subtle);">
                <button type="button" class="btn btn-primary btn-sm" id="legal-close-btn">Close</button>
            </div>
        `,
        onMount(body) {
            body.querySelector('#legal-close-btn')?.addEventListener('click', closeModal);
        }
    });
}
