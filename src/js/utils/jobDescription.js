import { escapeHtml } from './dom.js';

const SUMMARY_KEYS = new Set([
    'about_the_role',
    'about',
    'overview',
    'role_overview',
    'summary',
    'description'
]);

const SKIP_META_KEYS = new Set([
    'job_title',
    'title',
    'role',
    'position'
]);

const SECTION_LABEL_MAP = {
    responsibilities: 'Key Responsibilities',
    key_responsibilities: 'Key Responsibilities',
    required_skills_and_qualifications: 'Required Skills & Qualifications',
    required_skills: 'Required Skills',
    qualifications: 'Qualifications',
    preferred_skills: 'Preferred Skills',
    preferred_qualifications: 'Preferred Qualifications',
    nice_to_have: 'Nice to Have',
    benefits: 'Benefits & Perks',
    tech_stack: 'Tech Stack'
};

function formatKeyLabel(key) {
    const normalized = String(key || '')
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '_');
    if (SECTION_LABEL_MAP[normalized]) return SECTION_LABEL_MAP[normalized];
    return String(key || '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\b\w/g, c => c.toUpperCase());
}

function tryParseJson(raw) {
    if (typeof raw !== 'string') return raw;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return null;
    try {
        return JSON.parse(trimmed);
    } catch {
        return null;
    }
}

function splitColonPair(line) {
    const idx = line.indexOf(':');
    if (idx <= 0 || idx > 48) return null;
    const label = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (!label) return null;
    return { label, value };
}

function parseObjectEntry(obj, result) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;

    Object.entries(obj).forEach(([rawKey, val]) => {
        if (val === null || val === undefined) return;
        const normKey = rawKey.trim().toLowerCase().replace(/[\s-]+/g, '_');

        if (SKIP_META_KEYS.has(normKey)) return;

        if (SUMMARY_KEYS.has(normKey) && typeof val === 'string' && val.trim()) {
            result.summary = result.summary ? `${result.summary}\n\n${val.trim()}` : val.trim();
            return;
        }

        if (Array.isArray(val)) {
            const items = val
                .map(item => (typeof item === 'string' ? item.trim() : JSON.stringify(item)))
                .filter(Boolean);
            if (items.length > 0) {
                result.sections.push({
                    title: formatKeyLabel(rawKey),
                    items
                });
            }
            return;
        }

        if (typeof val === 'object') {
            const nestedItems = Object.entries(val)
                .map(([k, v]) => `${formatKeyLabel(k)}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
                .filter(Boolean);
            if (nestedItems.length > 0) {
                result.sections.push({
                    title: formatKeyLabel(rawKey),
                    items: nestedItems
                });
            }
            return;
        }

        const strVal = String(val).trim();
        if (!strVal) return;

        if (strVal.length <= 90) {
            result.metaChips.push({ label: formatKeyLabel(rawKey), value: strVal });
        } else {
            result.sections.push({
                title: formatKeyLabel(rawKey),
                items: [strVal]
            });
        }
    });
}

function parseStringArray(arr, result) {
    let currentSection = null;

    arr.forEach(entry => {
        if (typeof entry !== 'string') {
            if (entry && typeof entry === 'object') parseObjectEntry(entry, result);
            return;
        }
        const line = entry.trim();
        if (!line) return;

        const pair = splitColonPair(line);

        // Section header such as "Key Responsibilities:" or "Preferred Qualifications:"
        if (pair && !pair.value) {
            currentSection = { title: pair.label, items: [] };
            result.sections.push(currentSection);
            return;
        }

        if (pair && pair.value) {
            const normLabel = pair.label.toLowerCase().replace(/[\s-]+/g, '_');

            if (SKIP_META_KEYS.has(normLabel)) return;

            if (SUMMARY_KEYS.has(normLabel)) {
                result.summary = result.summary ? `${result.summary}\n\n${pair.value}` : pair.value;
                return;
            }

            if (!currentSection && pair.value.length <= 75) {
                result.metaChips.push({ label: pair.label, value: pair.value });
                return;
            }

            if (!currentSection) {
                currentSection = { title: pair.label, items: [pair.value] };
                result.sections.push(currentSection);
                currentSection = null;
                return;
            }

            currentSection.items.push(line);
            return;
        }

        if (!currentSection) {
            currentSection = { title: 'Details', items: [] };
            result.sections.push(currentSection);
        }
        currentSection.items.push(line);
    });

    result.sections = result.sections.filter(s => s.items.length > 0);
}

/**
 * Normalizes raw job description strings (JSON object, JSON array of objects,
 * JSON array of strings, or plain text) into a consistent UI model.
 */
export function parseJobDescription(rawDescription) {
    const result = {
        summary: '',
        metaChips: [],
        sections: [],
        isStructured: false
    };

    if (!rawDescription || !String(rawDescription).trim()) {
        return result;
    }

    const parsed = tryParseJson(rawDescription);

    if (Array.isArray(parsed)) {
        result.isStructured = true;
        const allObjects = parsed.every(item => item && typeof item === 'object' && !Array.isArray(item));
        if (allObjects) {
            parsed.forEach(obj => parseObjectEntry(obj, result));
        } else {
            parseStringArray(parsed, result);
        }
        return result;
    }

    if (parsed && typeof parsed === 'object') {
        result.isStructured = true;
        parseObjectEntry(parsed, result);
        return result;
    }

    // Plain-text fallback
    result.summary = String(rawDescription).trim();
    return result;
}

/**
 * Returns a clean, human-readable short summary for Job Cards (never raw JSON).
 */
export function getJobSummarySnippet(rawDescription, maxLen = 155) {
    const parsed = parseJobDescription(rawDescription);
    let text = parsed.summary;

    if (!text && parsed.sections.length > 0) {
        text = parsed.sections[0].items.slice(0, 2).join(' • ');
    }
    if (!text) {
        text = 'View full role details, responsibilities, and requirements.';
    }

    const compact = text.replace(/\s+/g, ' ').trim();
    return compact.length > maxLen ? `${compact.slice(0, maxLen).trim()}...` : compact;
}

function renderFormattedItemHtml(item) {
    const pair = splitColonPair(item);
    if (pair && pair.value) {
        return `<strong>${escapeHtml(pair.label)}:</strong> ${escapeHtml(pair.value)}`;
    }
    return escapeHtml(item);
}

/**
 * Renders structured job description HTML for the dedicated Job Detail page.
 */
export function renderStructuredJobDescriptionHtml(rawDescription) {
    const parsed = parseJobDescription(rawDescription);

    if (!parsed.summary && parsed.metaChips.length === 0 && parsed.sections.length === 0) {
        return `<p class="text-muted">No detailed description provided for this role.</p>`;
    }

    const metaHtml = parsed.metaChips.length > 0 ? `
        <div class="job-meta-pills">
            ${parsed.metaChips.map(chip => `
                <div class="job-meta-pill">
                    <span class="job-meta-pill-label">${escapeHtml(chip.label)}</span>
                    <strong class="job-meta-pill-value">${escapeHtml(chip.value)}</strong>
                </div>
            `).join('')}
        </div>
    ` : '';

    const summaryHtml = parsed.summary ? `
        <div class="job-detail-section">
            <h3 class="job-detail-section-title">About the Role</h3>
            <p class="job-detail-prose">${escapeHtml(parsed.summary).replace(/\n/g, '<br>')}</p>
        </div>
    ` : '';

    const sectionsHtml = parsed.sections.map(sec => `
        <div class="job-detail-section">
            <h3 class="job-detail-section-title">${escapeHtml(sec.title)}</h3>
            ${sec.items.length === 1 && !splitColonPair(sec.items[0])
                ? `<p class="job-detail-prose">${escapeHtml(sec.items[0])}</p>`
                : `<ul class="job-detail-list">
                        ${sec.items.map(item => `<li>${renderFormattedItemHtml(item)}</li>`).join('')}
                   </ul>`
            }
        </div>
    `).join('');

    return `
        <div class="job-structured-body">
            ${metaHtml}
            ${summaryHtml}
            ${sectionsHtml}
        </div>
    `;
}
