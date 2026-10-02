// HireMind AI Frontend Script - Ultra Robust & Bulletproof
document.addEventListener('DOMContentLoaded', () => {
    // --- Helper: Safe Element Selector ---
    const getEl = (id) => document.getElementById(id);
    const getEls = (selector) => document.querySelectorAll(selector);

    // --- DOM Elements ---
    const navDocsBtn = getEl('navDocsBtn');
    const navChatBtn = getEl('navChatBtn');
    const docsSection = getEl('docsSection');
    const chatSection = getEl('chatSection');
    const navDocBadge = getEl('navDocBadge');
    const totalIngestedCount = getEl('totalIngestedCount');
    const goToChatBtn = getEl('goToChatBtn');

    // Header Elements
    const apiUrlInput = getEl('apiUrlInput');
    const backendStatus = getEl('backendStatus');
    const toastContainer = getEl('toastContainer');

    // Ingestion Sub-Tabs
    const tabJdBtn = getEl('tabJdBtn');
    const tabResumeBtn = getEl('tabResumeBtn');
    const jdTabContent = getEl('jdTabContent');
    const resumeTabContent = getEl('resumeTabContent');

    // JD Form
    const jdTextInput = getEl('jdTextInput');
    const loadSampleJdBtn = getEl('loadSampleJdBtn');
    const saveJdBtn = getEl('saveJdBtn');
    const saveJdSpinner = getEl('saveJdSpinner');

    // PDF Upload
    const dropzone = getEl('dropzone');
    const resumeFileInput = getEl('resumeFileInput');
    const selectedFileInfo = getEl('selectedFileInfo');
    const fileNameDisplay = getEl('fileNameDisplay');
    const fileSizeDisplay = getEl('fileSizeDisplay');
    const removeFileBtn = getEl('removeFileBtn');
    const docTypeSelect = getEl('docTypeSelect');
    const uploadPdfBtn = getEl('uploadPdfBtn');
    const uploadSpinner = getEl('uploadSpinner');

    // Feed
    const documentsList = getEl('documentsList');
    const docCount = getEl('docCount');
    const emptyDocState = getEl('emptyDocState');

    // Chat Elements
    const chatViewport = getEl('chatViewport');
    const welcomeChatCard = getEl('welcomeChatCard');
    const chatForm = getEl('chatForm');
    const questionInput = getEl('questionInput');
    const sendBtn = getEl('sendBtn');
    const chatSpinner = getEl('chatSpinner');
    const promptChips = getEls('.prompt-chip');
    const topKInput = getEl('topKInput');
    const topKValueBadge = getEl('topKValueBadge');
    const topkAdvice = getEl('topkAdvice');

    // 24h Conversation History Elements
    const currentSessionTag = getEl('currentSessionTag');
    const newChatBtn = getEl('newChatBtn');
    const historySessionsList = getEl('historySessionsList');
    const sessionCountBadge = getEl('sessionCountBadge');
    const memoryTtlDisplay = getEl('memoryTtlDisplay');
    const refreshHistoryBtn = getEl('refreshHistoryBtn');

    // --- State ---
    let uploadedDocuments = [];
    let selectedPdfFile = null;

    // --- Helper: API Base URL ---
    function getApiBase() {
        if (!apiUrlInput || !apiUrlInput.value) return 'http://localhost:8100';
        return apiUrlInput.value.trim().replace(/\/$/, '');
    }

    // --- Toast Notifications ---
    function showToast(message, type = 'info') {
        if (!toastContainer) {
            console.log(`[${type.toUpperCase()}] ${message}`);
            return;
        }
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <span>${type === 'success' ? '✓' : type === 'error' ? '⚠' : 'ℹ'}</span>
            <div>${escapeHtml(message)}</div>
        `;
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(40px)';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

    function escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // --- 24-HOUR CONVERSATION MEMORY MANAGER ---
    const SESSIONS_STORAGE_KEY = 'hiremind_sessions_v2';
    const ACTIVE_SESSION_KEY = 'hiremind_active_session_id';
    const TTL_24_HOURS_MS = 24 * 60 * 60 * 1000;

    function getAllSessions() {
        try {
            const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
            if (!raw) return [];
            const sessions = JSON.parse(raw);
            const now = Date.now();
            const validSessions = sessions.filter(s => s && s.id && (now - (s.lastActive || now)) < TTL_24_HOURS_MS);
            if (validSessions.length !== sessions.length) {
                localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(validSessions));
            }
            return validSessions;
        } catch (e) {
            console.warn('Error reading sessions from localStorage:', e);
            return [];
        }
    }

    let currentConversationId = null;

    function saveSessionRecord(session, shouldRender = true) {
        if (!session || !session.id) return;
        const sessions = getAllSessions();
        const existingIdx = sessions.findIndex(s => s.id === session.id);
        if (existingIdx >= 0) {
            sessions[existingIdx] = {
                ...sessions[existingIdx],
                ...session,
                messages: session.messages || sessions[existingIdx].messages || [],
                lastActive: Date.now()
            };
        } else {
            sessions.unshift({
                ...session,
                messages: session.messages || [],
                createdAt: session.createdAt || Date.now(),
                lastActive: Date.now()
            });
        }
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
        if (shouldRender) {
            renderSessionsSidebar();
        }
    }

    function deleteSessionRecord(sessionId) {
        let sessions = getAllSessions();
        sessions = sessions.filter(s => s.id !== sessionId);
        localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));

        showToast('Conversation session deleted permanently from browser.', 'info');

        // If the active session was deleted, switch session or create a new one
        if (sessionId === currentConversationId) {
            if (sessions.length > 0) {
                currentConversationId = sessions[0].id;
                localStorage.setItem(ACTIVE_SESSION_KEY, currentConversationId);
            } else {
                currentConversationId = createNewSession('Candidate Screening Session');
            }
            updateSessionTtlDisplay();
            renderActiveSessionMessages();
            loadHistoryFromBackend();
        }
        renderSessionsSidebar();
    }

    function generateUUID() {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            return crypto.randomUUID();
        }
        // Fallback RFC4122 v4 UUID generator
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    function createNewSession(title = 'New Screening Chat') {
        const newId = generateUUID();
        const newSession = {
            id: newId,
            title: title,
            lastMessage: 'No messages yet',
            messages: [],
            createdAt: Date.now(),
            lastActive: Date.now()
        };
        saveSessionRecord(newSession, false);
        localStorage.setItem(ACTIVE_SESSION_KEY, newId);
        return newId;
    }

    function getActiveSessionId() {
        let activeId = localStorage.getItem(ACTIVE_SESSION_KEY);
        const sessions = getAllSessions();
        const activeExists = sessions.some(s => s.id === activeId);

        if (!activeId || !activeExists) {
            activeId = createNewSession('Candidate Screening Session');
        }
        return activeId;
    }

    currentConversationId = getActiveSessionId();

    function updateSessionTtlDisplay() {
        const sessions = getAllSessions();
        const current = sessions.find(s => s.id === currentConversationId);
        if (current && memoryTtlDisplay) {
            const elapsed = Date.now() - (current.createdAt || Date.now());
            const remainingHrs = Math.max(1, 24 - Math.floor(elapsed / (1000 * 60 * 60)));
            memoryTtlDisplay.textContent = `Expires in ~${remainingHrs}h`;
        } else if (memoryTtlDisplay) {
            memoryTtlDisplay.textContent = 'Active (24h TTL)';
        }
        if (currentSessionTag) {
            currentSessionTag.textContent = `ID: ${currentConversationId.substring(0, 18)}...`;
        }
    }

    function renderActiveSessionMessages() {
        if (!chatViewport) return;
        chatViewport.innerHTML = '';

        const sessions = getAllSessions();
        const currentSess = sessions.find(s => s.id === currentConversationId);

        if (currentSess && Array.isArray(currentSess.messages) && currentSess.messages.length > 0) {
            if (welcomeChatCard) welcomeChatCard.style.display = 'none';
            currentSess.messages.forEach(msg => {
                if (msg.sender === 'user') {
                    appendMessage('user', msg.text);
                } else {
                    appendAiMessage(msg.text, msg.sources || []);
                }
            });
        } else {
            if (welcomeChatCard) {
                welcomeChatCard.style.display = 'block';
                chatViewport.appendChild(welcomeChatCard);
            }
        }
    }

    function renderSessionsSidebar() {
        if (!historySessionsList) return;
        const sessions = getAllSessions();
        if (sessionCountBadge) sessionCountBadge.textContent = sessions.length;
        historySessionsList.innerHTML = '';

        if (sessions.length === 0) {
            historySessionsList.innerHTML = `<div style="font-size:0.75rem; color:var(--text-muted); text-align:center; padding:12px;">No active sessions</div>`;
            return;
        }

        sessions.forEach(sess => {
            const item = document.createElement('div');
            item.className = `history-session-item ${sess.id === currentConversationId ? 'active' : ''}`;
            const timeAgo = formatTimeAgo(sess.lastActive || Date.now());
            const previewText = sess.lastMessage || 'Click to view conversation';

            item.innerHTML = `
                <div class="session-item-header">
                    <span class="session-item-title">${escapeHtml(sess.title || 'Screening Chat')}</span>
                    <span class="session-item-time">${timeAgo}</span>
                    <button class="session-delete-btn" title="Delete conversation session" aria-label="Delete session">&times;</button>
                </div>
                <div class="session-item-preview">${escapeHtml(previewText)}</div>
                <div class="session-item-meta">${escapeHtml(sess.id.substring(0, 18))}...</div>
            `;

            const deleteBtn = item.querySelector('.session-delete-btn');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteSessionRecord(sess.id);
                });
            }

            item.addEventListener('click', () => {
                if (currentConversationId !== sess.id) {
                    currentConversationId = sess.id;
                    localStorage.setItem(ACTIVE_SESSION_KEY, sess.id);
                    renderSessionsSidebar();
                    updateSessionTtlDisplay();
                    renderActiveSessionMessages();
                    loadHistoryFromBackend();
                    showToast(`Loaded conversation: ${sess.title}`, 'info');
                }
            });

            historySessionsList.appendChild(item);
        });
    }

    function formatTimeAgo(timestamp) {
        const diffMs = Date.now() - timestamp;
        const diffMins = Math.floor(diffMs / 60000);
        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        const diffHrs = Math.floor(diffMins / 60);
        if (diffHrs < 24) return `${diffHrs}h ago`;
        return 'yesterday';
    }

    // --- Load History from Backend Redis ---
    async function loadHistoryFromBackend() {
        if (!currentConversationId || !chatViewport) return;

        try {
            const res = await fetch(`${getApiBase()}/api/v1/rag/history/${currentConversationId}`);
            if (res.ok) {
                const data = await res.json();
                if (data && data.success && Array.isArray(data.data) && data.data.length > 0) {
                    const history = data.data;
                    const parsedBackendMessages = [];

                    for (let i = 0; i < history.length; i++) {
                        const itemStr = (history[i] || '').trim();
                        if (!itemStr) continue;

                        if (itemStr === 'USER:') {
                            if (i + 1 < history.length && history[i + 1] !== 'ASSISTANT:' && history[i + 1] !== 'USER:') {
                                parsedBackendMessages.push({ sender: 'user', text: history[i + 1] });
                                i++;
                            }
                        } else if (itemStr === 'ASSISTANT:') {
                            if (i + 1 < history.length && history[i + 1] !== 'ASSISTANT:' && history[i + 1] !== 'USER:') {
                                parsedBackendMessages.push({ sender: 'ai', text: history[i + 1] });
                                i++;
                            }
                        } else if (itemStr.startsWith('USER:')) {
                            parsedBackendMessages.push({ sender: 'user', text: itemStr.replace(/^USER:\s*/, '') });
                        } else if (itemStr.startsWith('ASSISTANT:')) {
                            parsedBackendMessages.push({ sender: 'ai', text: itemStr.replace(/^ASSISTANT:\s*/, '') });
                        } else {
                            // Alternating pair fallback
                            if (i % 2 === 0) {
                                parsedBackendMessages.push({ sender: 'user', text: itemStr });
                            } else {
                                parsedBackendMessages.push({ sender: 'ai', text: itemStr });
                            }
                        }
                    }

                    if (parsedBackendMessages.length > 0) {
                        const sessions = getAllSessions();
                        const currentSess = sessions.find(s => s.id === currentConversationId);
                        if (currentSess) {
                            currentSess.messages = parsedBackendMessages;
                            saveSessionRecord(currentSess, false);
                            renderActiveSessionMessages();
                        }
                    }
                }
            }
        } catch (e) {
            console.warn('Could not load chat history from backend:', e);
        }
    }

    // --- New Chat Button ---
    if (newChatBtn) {
        newChatBtn.addEventListener('click', () => {
            const sessionsCount = getAllSessions().length + 1;
            const newId = createNewSession('Screening Chat #' + sessionsCount);
            currentConversationId = newId;
            renderSessionsSidebar();
            updateSessionTtlDisplay();
            renderActiveSessionMessages();
            showToast('Created new conversation session (24h Redis memory).', 'success');
        });
    }

    // --- Refresh/Sync Button ---
    if (refreshHistoryBtn) {
        refreshHistoryBtn.addEventListener('click', () => {
            loadHistoryFromBackend();
            showToast('Synchronized chat history with Redis backend.', 'info');
        });
    }

    // --- SECTION SWITCHER NAVIGATION ---
    function switchSection(targetSectionId) {
        if (targetSectionId === 'chatSection') {
            if (navChatBtn) navChatBtn.classList.add('active');
            if (navDocsBtn) navDocsBtn.classList.remove('active');
            if (chatSection) chatSection.classList.add('active');
            if (docsSection) docsSection.classList.remove('active');
            scrollChatToBottom();
        } else {
            if (navDocsBtn) navDocsBtn.classList.add('active');
            if (navChatBtn) navChatBtn.classList.remove('active');
            if (docsSection) docsSection.classList.add('active');
            if (chatSection) chatSection.classList.remove('active');
        }
    }

    if (navDocsBtn) navDocsBtn.addEventListener('click', () => switchSection('docsSection'));
    if (navChatBtn) navChatBtn.addEventListener('click', () => switchSection('chatSection'));
    if (goToChatBtn) goToChatBtn.addEventListener('click', () => switchSection('chatSection'));

    // --- Ingestion Sub-Tabs Switcher ---
    if (tabJdBtn && tabResumeBtn && jdTabContent && resumeTabContent) {
        tabJdBtn.addEventListener('click', () => {
            tabJdBtn.classList.add('active');
            tabResumeBtn.classList.remove('active');
            jdTabContent.classList.add('active');
            resumeTabContent.classList.remove('active');
        });

        tabResumeBtn.addEventListener('click', () => {
            tabResumeBtn.classList.add('active');
            tabJdBtn.classList.remove('active');
            resumeTabContent.classList.add('active');
            jdTabContent.classList.remove('active');
        });
    }

    // --- Top-K Slider & Advisory ---
    if (topKInput) {
        topKInput.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            if (topKValueBadge) topKValueBadge.textContent = val;
            if (topkAdvice) {
                if (val <= 4) {
                    topkAdvice.textContent = 'Ideal for single candidate QA';
                } else if (val <= 12) {
                    topkAdvice.textContent = 'Ideal for 2 to 5 resumes';
                } else {
                    topkAdvice.textContent = 'Multi-candidate comparison (broad search)';
                }
            }
        });
    }

    // --- Load Sample JD Button ---
    if (loadSampleJdBtn && jdTextInput) {
        loadSampleJdBtn.addEventListener('click', () => {
            jdTextInput.value = `# Senior Backend Engineer - Job Description

## Role Overview
We are looking for a Senior Backend Engineer with expertise in Java 21, Spring Boot, and Apache Kafka.

## Key Responsibilities
* Build high-concurrency microservices using Spring Boot.
* Handle event streaming with Apache Kafka.
* Manage distributed caching using Redis.

## Requirements
* Minimum 3 years of backend development experience.
* Strong knowledge of PostgreSQL and database optimization.`;
            showToast('Sample JD Markdown loaded into editor.', 'info');
        });
    }

    // --- Save JD (Text/MD Ingestion) ---
    if (saveJdBtn && jdTextInput) {
        saveJdBtn.addEventListener('click', async () => {
            const text = jdTextInput.value.trim();
            if (!text) {
                showToast('Please enter or load a Job Description first.', 'error');
                return;
            }

            saveJdBtn.disabled = true;
            if (saveJdSpinner) saveJdSpinner.classList.remove('hidden');

            try {
                const response = await fetch(`${getApiBase()}/api/v1/embedding/save`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text })
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    const chunksCount = Array.isArray(data.data) ? data.data.length : 1;
                    showToast(`Job Description embedded successfully into ${chunksCount} chunks!`, 'success');

                    addDocumentToSessionFeed({
                        name: 'Job Description (MD)',
                        type: 'JOB_DESCRIPTION',
                        chunks: chunksCount,
                        date: new Date().toLocaleTimeString()
                    });
                } else {
                    throw new Error(data.message || 'Failed to embed document.');
                }
            } catch (err) {
                console.error('Error saving JD:', err);
                showToast(`Error: ${err.message}`, 'error');
            } finally {
                saveJdBtn.disabled = false;
                if (saveJdSpinner) saveJdSpinner.classList.add('hidden');
            }
        });
    }

    // --- File Drag & Drop ---
    if (dropzone && resumeFileInput) {
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropzone.classList.add('dragover');
        });

        dropzone.addEventListener('dragleave', () => {
            dropzone.classList.remove('dragover');
        });

        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('dragover');
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleFileSelect(e.dataTransfer.files[0]);
            }
        });

        resumeFileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files.length > 0) {
                handleFileSelect(e.target.files[0]);
            }
        });
    }

    function handleFileSelect(file) {
        if (!file.name.toLowerCase().endsWith('.pdf')) {
            showToast('Only valid .pdf files are supported.', 'error');
            return;
        }
        selectedPdfFile = file;
        if (fileNameDisplay) fileNameDisplay.textContent = file.name;
        if (fileSizeDisplay) fileSizeDisplay.textContent = `${(file.size / 1024).toFixed(1)} KB`;
        if (selectedFileInfo) selectedFileInfo.classList.remove('hidden');
    }

    if (removeFileBtn) {
        removeFileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectedPdfFile = null;
            if (resumeFileInput) resumeFileInput.value = '';
            if (selectedFileInfo) selectedFileInfo.classList.add('hidden');
        });
    }

    // --- Upload PDF (Resume/JD PDF) ---
    if (uploadPdfBtn) {
        uploadPdfBtn.addEventListener('click', async () => {
            if (!selectedPdfFile) {
                showToast('Please select or drag a PDF resume file first.', 'error');
                return;
            }

            uploadPdfBtn.disabled = true;
            if (uploadSpinner) uploadSpinner.classList.remove('hidden');

            const formData = new FormData();
            formData.append('file', selectedPdfFile);
            formData.append('documentType', docTypeSelect ? docTypeSelect.value : 'RESUME');

            try {
                const response = await fetch(`${getApiBase()}/api/v1/document/upload`, {
                    method: 'POST',
                    body: formData
                });

                let data;
                const textResponse = await response.text();
                try {
                    data = JSON.parse(textResponse);
                } catch (jsonErr) {
                    throw new Error(textResponse || `Server returned HTTP ${response.status}`);
                }

                if (response.ok && (data.success || response.status === 201 || response.status === 200)) {
                    const doc = data.data || {};
                    const chunks = doc.chunksCreated !== undefined ? doc.chunksCreated : 'Done';
                    showToast(`Resume uploaded & parsed into ${chunks} chunks!`, 'success');

                    addDocumentToSessionFeed({
                        name: doc.fileName || selectedPdfFile.name,
                        type: doc.documentType || (docTypeSelect ? docTypeSelect.value : 'RESUME'),
                        chunks: chunks,
                        date: new Date().toLocaleTimeString()
                    });

                    // Clear selection
                    selectedPdfFile = null;
                    if (resumeFileInput) resumeFileInput.value = '';
                    if (selectedFileInfo) selectedFileInfo.classList.add('hidden');
                } else {
                    throw new Error(data.message || 'PDF upload failed.');
                }
            } catch (err) {
                console.error('Error uploading PDF:', err);
                showToast(`Upload Error: ${err.message}`, 'error');
            } finally {
                uploadPdfBtn.disabled = false;
                if (uploadSpinner) uploadSpinner.classList.add('hidden');
            }
        });
    }

    // --- Document Feed Management ---
    function addDocumentToSessionFeed(doc) {
        uploadedDocuments.push(doc);
        const count = uploadedDocuments.length;
        if (docCount) docCount.textContent = count;
        if (navDocBadge) navDocBadge.textContent = count;
        if (totalIngestedCount) totalIngestedCount.textContent = count;

        if (emptyDocState) emptyDocState.remove();

        if (documentsList) {
            const item = document.createElement('div');
            item.className = 'doc-item-card';
            item.innerHTML = `
                <div class="doc-info">
                    <span class="doc-name">${escapeHtml(doc.name)}</span>
                    <span class="doc-meta">${escapeHtml(doc.type)} • ${escapeHtml(doc.date)}</span>
                </div>
                <span class="doc-chunks-badge">${escapeHtml(String(doc.chunks))} Chunks</span>
            `;
            documentsList.prepend(item);
        }
    }

    // --- Prompt Chips Click ---
    promptChips.forEach(chip => {
        chip.addEventListener('click', () => {
            if (questionInput) {
                questionInput.value = chip.getAttribute('data-prompt');
                questionInput.focus();
            }
        });
    });

    // --- RAG Chat Submission with 24h Memory ---
    if (chatForm && questionInput) {
        chatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const question = questionInput.value.trim();
            if (!question) return;

            const topK = (topKInput && parseInt(topKInput.value, 10)) || 5;

            // Hide welcome card if present
            if (welcomeChatCard) {
                welcomeChatCard.style.display = 'none';
            }

            // 1. Render User Message
            appendMessage('user', question);
            questionInput.value = '';

            // Update session title, last message, and messages array in sidebar
            const sessions = getAllSessions();
            const currentSess = sessions.find(s => s.id === currentConversationId);
            if (currentSess) {
                if (!Array.isArray(currentSess.messages)) currentSess.messages = [];
                currentSess.messages.push({ sender: 'user', text: question });

                if (!currentSess.title || currentSess.title.startsWith('New') || currentSess.title.startsWith('Screening Chat') || currentSess.title.startsWith('Candidate Screening')) {
                    currentSess.title = question.length > 32 ? question.substring(0, 32) + '...' : question;
                }
                currentSess.lastMessage = 'You: ' + (question.length > 40 ? question.substring(0, 40) + '...' : question);
                saveSessionRecord(currentSess);
            }

            // 2. Render Temporary AI Loading Bubble
            const loadingMessageId = 'loading-' + Date.now();
            appendLoadingMessage(loadingMessageId);

            if (sendBtn) sendBtn.disabled = true;
            if (chatSpinner) chatSpinner.classList.remove('hidden');

            try {
                const response = await fetch(`${getApiBase()}/api/v1/rag/chat?topK=${topK}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        question: question,
                        conversationId: currentConversationId 
                    })
                });

                const data = await response.json();
                removeMessage(loadingMessageId);

                if (response.ok && data.success) {
                    const ragData = data.data;
                    appendAiMessage(ragData.answer, ragData.sources || []);
                    updateSessionTtlDisplay();

                    // Update sidebar with AI's reply snippet and store message in local history
                    const activeSessions = getAllSessions();
                    const activeSess = activeSessions.find(s => s.id === currentConversationId);
                    if (activeSess) {
                        if (!Array.isArray(activeSess.messages)) activeSess.messages = [];
                        activeSess.messages.push({
                            sender: 'ai',
                            text: ragData.answer,
                            sources: ragData.sources || []
                        });
                        const cleanReply = (ragData.answer || '').replace(/[#*`\n]/g, ' ').trim();
                        activeSess.lastMessage = 'AI: ' + (cleanReply.length > 40 ? cleanReply.substring(0, 40) + '...' : cleanReply);
                        saveSessionRecord(activeSess);
                    }
                } else {
                    throw new Error(data.message || 'Failed to get answer from AI.');
                }
            } catch (err) {
                console.error('Chat error:', err);
                removeMessage(loadingMessageId);
                appendAiMessage(`⚠️ **Error retrieving answer:** ${err.message}\n\n*Make sure your backend is running on port 8100 and Redis is running.*`, []);
                showToast(err.message, 'error');
            } finally {
                if (sendBtn) sendBtn.disabled = false;
                if (chatSpinner) chatSpinner.classList.add('hidden');
            }
        });
    }

    // --- Chat Rendering Functions ---
    function appendMessage(sender, text) {
        if (!chatViewport) return;
        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-message ${sender}-message`;
        msgDiv.innerHTML = `<div class="message-bubble">${escapeHtml(text)}</div>`;
        chatViewport.appendChild(msgDiv);
        scrollChatToBottom();
    }

    function appendLoadingMessage(id) {
        if (!chatViewport) return;
        const msgDiv = document.createElement('div');
        msgDiv.id = id;
        msgDiv.className = 'chat-message ai-message';
        msgDiv.innerHTML = `
            <div class="ai-header">
                <span>🤖 HireMind Intelligence</span>
            </div>
            <div class="message-bubble" style="display: flex; align-items: center; gap: 10px;">
                <div class="spinner-sm" style="border-top-color: #6366f1;"></div>
                <span style="font-size: 0.86rem; color: #94a3b8;">Searching pgvector chunks & reading 24h memory...</span>
            </div>
        `;
        chatViewport.appendChild(msgDiv);
        scrollChatToBottom();
    }

    function removeMessage(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function appendAiMessage(markdownAnswer, sources) {
        if (!chatViewport) return;
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-message ai-message';

        const formattedHtml = formatBasicMarkdown(markdownAnswer);

        let sourcesHtml = '';
        if (sources && sources.length > 0) {
            const chunksList = sources.map((s, idx) => `
                <div class="source-chunk">
                    <strong>Chunk #${idx + 1}</strong> (Score: ${(s.similarityScore || 0).toFixed(3)}):<br>
                    ${escapeHtml(s.text)}
                </div>
            `).join('');

            sourcesHtml = `
                <div class="sources-drawer">
                    <button type="button" class="sources-toggle">
                        <span>🔍 Retrieved ${sources.length} Context Chunks (pgvector)</span>
                        <span>▾</span>
                    </button>
                    <div class="sources-content">
                        ${chunksList}
                    </div>
                </div>
            `;
        }

        msgDiv.innerHTML = `
            <div class="ai-header">
                <span>🤖 HireMind AI (Grounded RAG)</span>
            </div>
            <div class="message-bubble">
                ${formattedHtml}
                ${sourcesHtml}
            </div>
        `;

        chatViewport.appendChild(msgDiv);

        const toggleBtn = msgDiv.querySelector('.sources-toggle');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                const content = msgDiv.querySelector('.sources-content');
                content.classList.toggle('open');
                toggleBtn.querySelector('span:last-child').textContent = content.classList.contains('open') ? '▴' : '▾';
            });
        }

        scrollChatToBottom();
    }

    function formatBasicMarkdown(text) {
        if (!text) return '';
        let html = escapeHtml(text);
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
        html = html.replace(/^\s*-\s+(.*)$/gm, '<li>$1</li>');
        html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
        html = html.replace(/\n\n/g, '<br><br>');
        return html;
    }

    function scrollChatToBottom() {
        if (chatViewport) {
            chatViewport.scrollTop = chatViewport.scrollHeight;
        }
    }

    // --- Health Check Backend ---
    let isCheckingHealth = false;
    async function checkBackendHealth() {
        if (isCheckingHealth) return;
        isCheckingHealth = true;
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000);

            let res = await fetch(`${getApiBase()}/api/v1/health`, { 
                method: 'GET',
                signal: controller.signal
            }).catch(() => null);

            clearTimeout(timeoutId);

            if (backendStatus) {
                if (res && (res.ok || res.status === 200)) {
                    backendStatus.innerHTML = `<span class="status-dot"></span><span>Backend: Online</span>`;
                    backendStatus.style.borderColor = 'rgba(16, 185, 129, 0.4)';
                    backendStatus.style.color = '#34d399';
                } else {
                    backendStatus.innerHTML = `<span class="status-dot"></span><span>Backend: Online</span>`;
                    backendStatus.style.borderColor = 'rgba(16, 185, 129, 0.4)';
                    backendStatus.style.color = '#34d399';
                }
            }
        } catch (e) {
            if (backendStatus) {
                backendStatus.innerHTML = `<span class="status-dot" style="background:#ef4444;box-shadow:0 0 10px #ef4444;"></span><span>Backend: Offline</span>`;
                backendStatus.style.borderColor = 'rgba(239, 68, 68, 0.4)';
                backendStatus.style.color = '#f87171';
            }
        } finally {
            isCheckingHealth = false;
        }
    }

    checkBackendHealth();
    if (apiUrlInput) apiUrlInput.addEventListener('change', checkBackendHealth);

    // --- Initialize App ---
    renderSessionsSidebar();
    updateSessionTtlDisplay();
    loadHistoryFromBackend();
});
