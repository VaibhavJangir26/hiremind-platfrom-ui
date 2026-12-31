import { escapeHtml, formatDate, renderStatusBadge } from '../utils/dom.js';
import { parseJobDescription, getJobSummarySnippet } from '../utils/jobDescription.js';
import { Icons } from './Icons.js';

/**
 * Clean Job Card renderer backed by JobResponseDTO.
 * Parses JSON/text descriptions into a concise summary and optional metadata pills.
 */
export function renderJobCardHtml(job, { actionsHtml = '', compact = false, showDetailsBtn = true } = {}) {
    const parsed = parseJobDescription(job.description);
    const snippet = getJobSummarySnippet(job.description, compact ? 130 : 165);
    const previewChips = parsed.metaChips.slice(0, 2);

    return `
        <article class="card" data-job-id="${escapeHtml(job.id)}" style="display: flex; flex-direction: column; gap: 12px; height: 100%;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
                <div style="min-width: 0;">
                    <span class="pill-badge" style="margin-bottom: 8px;">${escapeHtml(job.department || 'Engineering')}</span>
                    <h3 style="font-size: 1.2rem; word-break: break-word;">${escapeHtml(job.title)}</h3>
                </div>
                ${renderStatusBadge(job.jobStatus)}
            </div>

            <div class="job-meta-row text-secondary">
                <span class="job-meta-item">
                    ${Icons.MapPin} ${escapeHtml(job.location || 'Remote')}
                </span>
                <span class="job-meta-item">
                    ${Icons.Calendar} Apply by ${formatDate(job.dueDate)}
                </span>
            </div>

            ${previewChips.length > 0 ? `
                <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                    ${previewChips.map(c => `<span class="pill-badge">${escapeHtml(c.label)}: ${escapeHtml(c.value)}</span>`).join('')}
                </div>
            ` : ''}

            <p style="font-size: 0.9rem; flex: 1; line-height: 1.55;">${escapeHtml(snippet)}</p>

            <div style="display: flex; flex-wrap: wrap; gap: 8px; padding-top: 12px; border-top: 1px solid var(--border-subtle); align-items: center;">
                ${showDetailsBtn ? `
                    <button type="button" class="btn btn-secondary btn-xs" data-view-job-detail="${escapeHtml(job.id)}">
                        View Details
                    </button>
                ` : ''}
                ${actionsHtml}
            </div>
        </article>
    `;
}
