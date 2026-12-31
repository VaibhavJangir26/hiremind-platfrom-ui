import { applyToJob } from '../api.js';
import { escapeHtml, formatDate } from '../utils/dom.js';
import { openModal, closeModal } from './Modal.js';
import { showToast } from './Toast.js';
import { Icons } from './Icons.js';

/**
 * Reusable Job Application Modal mapped 1:1 to
 * POST /api/v1/applicant/job/apply (multipart/form-data: jobId, coverLetter, resume PDF).
 */
export function openApplyModal(job, { onSubmitted } = {}) {
    let selectedFile = null;

    openModal({
        title: `Apply: ${job.title}`,
        subtitle: `${job.department || 'Engineering'} • ${job.location || 'Remote'} • Deadline: ${formatDate(job.dueDate)}`,
        bodyHtml: `
            <form id="apply-job-form" class="form-grid">
                <div class="form-group full-width">
                    <label class="form-label">Resume PDF *</label>
                    <div class="upload-dropzone" id="apply-pdf-dropzone" style="padding: 20px;">
                        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; font-weight: 600;">
                            ${Icons.Upload}
                            <span id="apply-upload-label">Click or drag &amp; drop your PDF resume</span>
                            <span class="form-hint" id="apply-file-meta">Accepted format: .pdf</span>
                        </div>
                        <input type="file" id="apply-pdf-input" accept="application/pdf,.pdf" class="hidden">
                    </div>
                </div>

                <div class="form-group full-width">
                    <label class="form-label" for="apply-cover-letter">Cover Letter / Note to Bluewave Hiring Team (Optional)</label>
                    <textarea id="apply-cover-letter" class="textarea-field" rows="4" placeholder="Highlight your Java / Spring Boot or Flutter production projects..."></textarea>
                </div>

                <div class="full-width" style="display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" id="apply-cancel-btn">Cancel</button>
                    <button type="submit" class="btn btn-primary" id="apply-submit-btn">
                        Submit Application ${Icons.ArrowRight}
                    </button>
                </div>
            </form>
        `,
        onMount(body) {
            const dropzone = body.querySelector('#apply-pdf-dropzone');
            const fileInput = body.querySelector('#apply-pdf-input');
            const uploadLabel = body.querySelector('#apply-upload-label');
            const fileMeta = body.querySelector('#apply-file-meta');

            function setFile(file) {
                if (!file) return;
                const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
                if (!isPdf) {
                    showToast('Please select a valid PDF file.', 'error');
                    return;
                }
                selectedFile = file;
                const sizeKb = Math.max(1, Math.round(file.size / 1024));
                uploadLabel.textContent = file.name;
                fileMeta.textContent = `${sizeKb} KB • Ready to upload`;
            }

            body.querySelector('#apply-cancel-btn')?.addEventListener('click', closeModal);
            dropzone?.addEventListener('click', () => fileInput?.click());

            dropzone?.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropzone.classList.add('dragover');
            });
            dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
            dropzone?.addEventListener('drop', (e) => {
                e.preventDefault();
                dropzone.classList.remove('dragover');
                const file = e.dataTransfer?.files?.[0];
                if (file) setFile(file);
            });

            fileInput?.addEventListener('change', (e) => {
                const file = e.target.files?.[0];
                if (file) setFile(file);
            });

            body.querySelector('#apply-job-form')?.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (!selectedFile) {
                    showToast('Please attach your PDF resume before submitting.', 'error');
                    return;
                }

                const btn = body.querySelector('#apply-submit-btn');
                const coverLetter = body.querySelector('#apply-cover-letter').value.trim();

                btn.disabled = true;
                btn.innerHTML = '<span class="spinner"></span> Uploading &amp; Submitting...';
                try {
                    const res = await applyToJob({
                        jobId: job.id,
                        coverLetter,
                        resumeFile: selectedFile
                    });
                    showToast(res?.message || 'Application submitted successfully!', 'success');
                    closeModal();
                    onSubmitted?.();
                } catch (err) {
                    showToast(err.message, 'error');
                } finally {
                    if (document.body.contains(btn)) {
                        btn.disabled = false;
                        btn.innerHTML = `Submit Application ${Icons.ArrowRight}`;
                    }
                }
            });
        }
    });
}
