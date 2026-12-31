import {
    login,
    signup,
    verifyOtp,
    recruiterSignup,
    recruiterVerifyOtp,
    checkAvailability,
    forgotPassword,
    resetPassword
} from '../api.js';
import { getLocalTimeZone, escapeHtml } from '../utils/dom.js';
import { showToast } from './Toast.js';
import { openModal, closeModal } from './Modal.js';

/**
 * Opens reusable Login / Signup (with 6-digit OTP) / Forgot-Password modal.
 * Separates Candidate vs Recruiter onboarding cleanly within one platform.
 */
export function openAuthModal({ initialMode = 'login', initialPortal = 'candidate', onSuccess = null } = {}) {
    let mode = initialMode; // 'login' | 'signup' | 'otp' | 'forgot' | 'reset'
    let portal = initialPortal === 'recruiter' ? 'recruiter' : 'candidate'; // 'candidate' | 'recruiter'
    let pendingEmail = '';

    function isRecruiterPortal() {
        return portal === 'recruiter';
    }

    function getHeaderMeta() {
        const portalTitle = isRecruiterPortal() ? 'Recruiter' : 'Candidate';
        const map = {
            login: {
                title: isRecruiterPortal() ? 'Recruiter Hub Sign In' : 'Sign In to Bluewave',
                subtitle: isRecruiterPortal()
                    ? 'Access Bluewave hiring pipelines, Gemini ATS screening, and RAG Co-Pilot.'
                    : 'Access your Candidate Portal to manage your profile and track applications.'
            },
            signup: {
                title: `Create ${portalTitle} Account`,
                subtitle: isRecruiterPortal()
                    ? 'Register a Bluewave recruiter account via OTP (/auth/recruiter/signup).'
                    : 'Join Bluewave Careers to save your profile and apply for Java & Flutter roles.'
            },
            otp: {
                title: `Verify ${portalTitle} OTP`,
                subtitle: `Enter the 6-digit verification code sent to ${pendingEmail}.`
            },
            forgot: {
                title: 'Reset Password',
                subtitle: 'We will send a 6-digit reset OTP to your registered email.'
            },
            reset: {
                title: 'Confirm New Password',
                subtitle: `Enter the 6-digit OTP sent to ${pendingEmail} and choose a new password.`
            }
        };
        return map[mode];
    }

    function renderPortalSwitchBanner() {
        if (mode !== 'login' && mode !== 'signup') return '';
        if (isRecruiterPortal()) {
            return `
                <div class="notice-banner info" style="justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap;">
                    <span><strong>Recruiter Portal Mode</strong> (<code>ROLE_RECRUITER</code>)</span>
                    <button type="button" class="btn btn-ghost btn-xs" data-switch-portal="candidate">Switch to Candidate</button>
                </div>
            `;
        }
        return `
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px; font-size: 0.78rem; flex-wrap: wrap;" class="text-secondary">
                <span>Portal: <strong>Candidate</strong></span>
                <button type="button" class="btn btn-ghost btn-xs" data-switch-portal="recruiter">Bluewave Recruiter? Switch here</button>
            </div>
        `;
    }

    function renderFormBody() {
        const headerBanner = renderPortalSwitchBanner();

        if (mode === 'login') {
            return `
                ${headerBanner}
                <div class="tabs-header" style="margin-bottom: 18px;">
                    <button type="button" class="tab-btn active" data-auth-mode="login">Sign In</button>
                    <button type="button" class="tab-btn" data-auth-mode="signup">Create ${isRecruiterPortal() ? 'Recruiter' : 'Candidate'} Account</button>
                </div>
                <form id="auth-login-form" class="form-grid">
                    <div class="form-group full-width">
                        <label class="form-label" for="login-username">Username or Email</label>
                        <input id="login-username" class="input-field" type="text" required placeholder="e.g. alex_dev">
                    </div>
                    <div class="form-group full-width">
                        <label class="form-label" for="login-password">Password</label>
                        <input id="login-password" class="input-field" type="password" required minlength="8" placeholder="Minimum 8 characters">
                    </div>
                    <div class="full-width" style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-ghost btn-xs" data-auth-mode="forgot">Forgot password?</button>
                        <button type="submit" class="btn btn-primary" id="auth-submit-btn">Sign In</button>
                    </div>
                </form>
            `;
        }

        if (mode === 'signup') {
            return `
                ${headerBanner}
                <div class="tabs-header" style="margin-bottom: 18px;">
                    <button type="button" class="tab-btn" data-auth-mode="login">Sign In</button>
                    <button type="button" class="tab-btn active" data-auth-mode="signup">Create ${isRecruiterPortal() ? 'Recruiter' : 'Candidate'} Account</button>
                </div>
                <form id="auth-signup-form" class="form-grid">
                    <div class="form-group full-width">
                        <label class="form-label" for="signup-email">Email Address</label>
                        <input id="signup-email" class="input-field" type="email" required placeholder="you@example.com">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="signup-username">Username</label>
                        <input id="signup-username" class="input-field" type="text" required placeholder="unique_handle">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="signup-timezone">Time Zone</label>
                        <input id="signup-timezone" class="input-field" type="text" required value="${escapeHtml(getLocalTimeZone())}">
                    </div>
                    <div class="form-group full-width">
                        <label class="form-label" for="signup-password">Password (min 8 chars)</label>
                        <input id="signup-password" class="input-field" type="password" required minlength="8" placeholder="At least 8 characters">
                    </div>
                    <div class="full-width notice-banner ${isRecruiterPortal() ? 'warning' : 'info'}" style="font-size: 0.78rem;">
                        <span>
                            ${isRecruiterPortal()
                                ? 'Registering as <strong>ROLE_RECRUITER</strong>. You will verify via 6-digit email OTP before posting jobs.'
                                : 'Registering as <strong>ROLE_CANDIDATE</strong>. Verify your email via 6-digit OTP to start applying.'}
                        </span>
                    </div>
                    <div class="full-width" style="display: flex; justify-content: flex-end;">
                        <button type="submit" class="btn btn-primary" id="auth-submit-btn">Send Verification OTP</button>
                    </div>
                </form>
            `;
        }

        if (mode === 'otp') {
            return `
                <form id="auth-otp-form" class="form-grid">
                    <div class="form-group full-width">
                        <label class="form-label" for="otp-email">Email</label>
                        <input id="otp-email" class="input-field" type="email" required value="${escapeHtml(pendingEmail)}">
                    </div>
                    <div class="form-group full-width">
                        <label class="form-label" for="otp-code">6-Digit OTP</label>
                        <input id="otp-code" class="input-field" type="text" required pattern="\\d{6}" maxlength="6" placeholder="123456">
                    </div>
                    <div class="full-width" style="display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-ghost btn-sm" data-auth-mode="signup">Back</button>
                        <button type="submit" class="btn btn-primary" id="auth-submit-btn">Verify &amp; Activate</button>
                    </div>
                </form>
            `;
        }

        if (mode === 'forgot') {
            return `
                <form id="auth-forgot-form" class="form-grid">
                    <div class="form-group full-width">
                        <label class="form-label" for="forgot-email">Registered Email</label>
                        <input id="forgot-email" class="input-field" type="email" required placeholder="you@example.com">
                    </div>
                    <div class="full-width" style="display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
                        <button type="button" class="btn btn-ghost btn-sm" data-auth-mode="login">Back to Sign In</button>
                        <button type="submit" class="btn btn-primary" id="auth-submit-btn">Send Reset OTP</button>
                    </div>
                </form>
            `;
        }

        return `
            <form id="auth-reset-form" class="form-grid">
                <div class="form-group full-width">
                    <label class="form-label" for="reset-email">Email</label>
                    <input id="reset-email" class="input-field" type="email" required value="${escapeHtml(pendingEmail)}">
                </div>
                <div class="form-group">
                    <label class="form-label" for="reset-otp">6-Digit OTP</label>
                    <input id="reset-otp" class="input-field" type="text" required pattern="\\d{6}" maxlength="6" placeholder="123456">
                </div>
                <div class="form-group">
                    <label class="form-label" for="reset-password">New Password</label>
                    <input id="reset-password" class="input-field" type="password" required minlength="8" placeholder="Min 8 chars">
                </div>
                <div class="full-width" style="display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-ghost btn-sm" data-auth-mode="login">Back to Sign In</button>
                    <button type="submit" class="btn btn-primary" id="auth-submit-btn">Update Password</button>
                </div>
            </form>
        `;
    }

    function mountModal() {
        const meta = getHeaderMeta();
        openModal({
            title: meta.title,
            subtitle: meta.subtitle,
            bodyHtml: renderFormBody(),
            onMount(body) {
                body.querySelectorAll('[data-auth-mode]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        mode = btn.dataset.authMode;
                        mountModal();
                    });
                });

                body.querySelectorAll('[data-switch-portal]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        portal = btn.dataset.switchPortal;
                        mountModal();
                    });
                });

                bindLogin(body);
                bindSignup(body);
                bindOtp(body);
                bindForgot(body);
                bindReset(body);
            }
        });
    }

    async function handleSubmit(btn, fn) {
        const original = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Processing...';
        try {
            await fn();
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            if (document.body.contains(btn)) {
                btn.disabled = false;
                btn.innerHTML = original;
            }
        }
    }

    function bindLogin(body) {
        body.querySelector('#auth-login-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = body.querySelector('#auth-submit-btn');
            handleSubmit(btn, async () => {
                const username = body.querySelector('#login-username').value.trim();
                const password = body.querySelector('#login-password').value;
                const res = await login({ username, password });
                showToast(res.message || 'Welcome back to Bluewave!', 'success');
                closeModal();
                onSuccess?.(res);
            });
        });
    }

    function bindSignup(body) {
        body.querySelector('#auth-signup-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = body.querySelector('#auth-submit-btn');
            handleSubmit(btn, async () => {
                const email = body.querySelector('#signup-email').value.trim();
                const username = body.querySelector('#signup-username').value.trim();
                const password = body.querySelector('#signup-password').value;
                const timeZone = body.querySelector('#signup-timezone').value.trim() || 'UTC';

                const availability = await checkAvailability({ email, username });
                if (availability.emailAvailable === false) {
                    throw new Error('This email is already registered.');
                }
                if (availability.usernameAvailable === false) {
                    throw new Error('This username is already taken.');
                }

                const payload = { email, username, password, timeZone };
                const res = isRecruiterPortal()
                    ? await recruiterSignup(payload)
                    : await signup(payload);

                pendingEmail = email;
                showToast(res.message || 'Verification OTP sent to your email.', 'success');
                mode = 'otp';
                mountModal();
            });
        });
    }

    function bindOtp(body) {
        body.querySelector('#auth-otp-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = body.querySelector('#auth-submit-btn');
            handleSubmit(btn, async () => {
                const email = body.querySelector('#otp-email').value.trim();
                const otp = body.querySelector('#otp-code').value.trim();
                const res = isRecruiterPortal()
                    ? await recruiterVerifyOtp({ email, otp })
                    : await verifyOtp({ email, otp });
                showToast(res.message || 'Account verified! You are now signed in.', 'success');
                closeModal();
                onSuccess?.(res);
            });
        });
    }

    function bindForgot(body) {
        body.querySelector('#auth-forgot-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = body.querySelector('#auth-submit-btn');
            handleSubmit(btn, async () => {
                const email = body.querySelector('#forgot-email').value.trim();
                const res = await forgotPassword(email);
                pendingEmail = email;
                showToast(res.message || 'Reset OTP sent to your email.', 'success');
                mode = 'reset';
                mountModal();
            });
        });
    }

    function bindReset(body) {
        body.querySelector('#auth-reset-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = body.querySelector('#auth-submit-btn');
            handleSubmit(btn, async () => {
                const email = body.querySelector('#reset-email').value.trim();
                const otp = body.querySelector('#reset-otp').value.trim();
                const newPassword = body.querySelector('#reset-password').value;
                const res = await resetPassword({ email, otp, newPassword });
                showToast(res.message || 'Password updated. Please sign in.', 'success');
                mode = 'login';
                mountModal();
            });
        });
    }

    mountModal();
}
