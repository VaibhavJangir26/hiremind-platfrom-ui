import { escapeHtml } from '../utils/dom.js';

export function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = '';

    const textNode = document.createElement('div');
    textNode.style.fontWeight = '500';
    textNode.innerHTML = escapeHtml(message);
    toast.appendChild(textNode);

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
        setTimeout(() => toast.remove(), 260);
    }, 4000);
}
