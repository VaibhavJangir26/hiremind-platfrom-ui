import { escapeHtml } from '../utils/dom.js';

let activeKeyHandler = null;

/**
 * Reusable accessible modal dialog rendered inside #modal-root.
 */
export function openModal({ title, subtitle = '', bodyHtml, large = false, onMount }) {
    const root = document.getElementById('modal-root');
    if (!root) return null;

    closeModal();

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
        <div class="modal-dialog ${large ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
            <div class="modal-header">
                <div>
                    <h3 style="font-size: 1.35rem; margin-bottom: 4px;">${escapeHtml(title)}</h3>
                    ${subtitle ? `<p style="font-size: 0.84rem;">${escapeHtml(subtitle)}</p>` : ''}
                </div>
                <button type="button" class="modal-close-btn" aria-label="Close modal">&times;</button>
            </div>
            <div class="modal-body">${bodyHtml}</div>
        </div>
    `;

    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });
    backdrop.querySelector('.modal-close-btn')?.addEventListener('click', closeModal);

    activeKeyHandler = (e) => {
        if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', activeKeyHandler);

    root.appendChild(backdrop);

    if (typeof onMount === 'function') {
        onMount(backdrop.querySelector('.modal-body'));
    }

    return backdrop;
}

export function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
    if (activeKeyHandler) {
        document.removeEventListener('keydown', activeKeyHandler);
        activeKeyHandler = null;
    }
}
