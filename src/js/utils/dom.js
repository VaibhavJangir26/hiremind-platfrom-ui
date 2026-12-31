/**
 * Shared DOM, formatting, and UI rendering helpers (pure Vanilla JS, zero dependencies).
 */

export function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function formatDate(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return escapeHtml(value);
    return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

export function formatDateTime(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return escapeHtml(value);
    return d.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

export function getInitials(name) {
    if (!name) return 'BW';
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getLocalTimeZone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
        return 'UTC';
    }
}

export function renderStatusBadge(status) {
    if (!status) return '';
    const normalized = String(status).toUpperCase();
    const cssClass = `status-${normalized.toLowerCase()}`;
    return `<span class="status-badge ${escapeHtml(cssClass)}">${escapeHtml(normalized.replace(/_/g, ' '))}</span>`;
}

/**
 * Renders reusable pagination controls compatible with backend PageResponse<T>.
 */
export function renderPagination(pageData, prefix) {
    if (!pageData || pageData.totalPages <= 1) {
        return pageData && typeof pageData.totalElements === 'number'
            ? `<div class="pagination-bar"><span>Showing ${pageData.content?.length || 0} of ${pageData.totalElements} record(s)</span></div>`
            : '';
    }

    const current = pageData.pageNumber ?? 0;
    const total = pageData.totalPages ?? 1;

    return `
        <div class="pagination-bar">
            <span>Page ${current + 1} of ${total} (${pageData.totalElements} total)</span>
            <div style="display: flex; gap: 8px;">
                <button class="btn btn-secondary btn-xs" data-page-action="${escapeHtml(prefix)}" data-page="${current - 1}" ${!pageData.hasPrevious ? 'disabled' : ''}>
                    Previous
                </button>
                <button class="btn btn-secondary btn-xs" data-page-action="${escapeHtml(prefix)}" data-page="${current + 1}" ${!pageData.hasNext ? 'disabled' : ''}>
                    Next
                </button>
            </div>
        </div>
    `;
}
