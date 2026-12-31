import { escapeHtml } from '../utils/dom.js';

/**
 * Full-card spinner loader with accessible status text.
 */
export function renderPageLoaderHtml(title = 'Loading...', subtitle = 'Fetching latest data from Bluewave') {
    return `
        <div class="card page-loader-card" role="status" aria-live="polite">
            <div class="loader-ring"></div>
            <h3 style="font-size: 1.15rem; margin-top: 14px;">${escapeHtml(title)}</h3>
            ${subtitle ? `<p style="font-size: 0.86rem; margin-top: 4px;">${escapeHtml(subtitle)}</p>` : ''}
        </div>
    `;
}

/**
 * Shimmer skeleton grid for job boards and card lists.
 */
export function renderSkeletonCardsHtml(count = 3) {
    return `
        <div class="jobs-grid" role="status" aria-label="Loading roles">
            ${Array.from({ length: count }).map(() => `
                <div class="card skeleton-card">
                    <div class="skeleton-line skeleton-pill"></div>
                    <div class="skeleton-line skeleton-title"></div>
                    <div class="skeleton-line skeleton-meta"></div>
                    <div class="skeleton-line skeleton-text"></div>
                    <div class="skeleton-line skeleton-text short"></div>
                    <div class="skeleton-footer">
                        <div class="skeleton-line skeleton-btn"></div>
                        <div class="skeleton-line skeleton-btn"></div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

/**
 * Shimmer skeleton rows for application/applicant tables.
 */
export function renderTableLoaderHtml(rows = 4) {
    return `
        <div class="card" role="status" aria-label="Loading records">
            <div style="display: flex; flex-direction: column; gap: 14px;">
                ${Array.from({ length: rows }).map(() => `
                    <div class="skeleton-table-row">
                        <div class="skeleton-line" style="width: 28%; height: 16px;"></div>
                        <div class="skeleton-line" style="width: 20%; height: 14px;"></div>
                        <div class="skeleton-line" style="width: 18%; height: 22px; border-radius: 999px;"></div>
                        <div class="skeleton-line" style="width: 14%; height: 26px; border-radius: 999px;"></div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}
