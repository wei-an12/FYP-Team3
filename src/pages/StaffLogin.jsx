import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase, otpClient } from '../lib/supabaseClient';
import { getDashboardByRole, normalizeStaffRole } from '../lib/staffRoutes';
import Button from '../components/Button';
import TextField from '../components/TextField';
import Dialog from '../components/Dialog';
import OtpInput from '../components/OtpInput';
import clinicLogo from '../assets/logo-horizontal.svg';
import './Auth.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY_OTP = ['', '', '', '', '', ''];

function normalizePhone(rawPhone) {
  if (!rawPhone) return '';
  const cleaned = rawPhone.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 8) return `+65${digits}`;
  if (digits.startsWith('65') && digits.length === 10) return `+${digits}`;
  return '';
}

function maskPhone(e164Phone) {
  if (!e164Phone || e164Phone.length < 7) return e164Phone;
  return `${e164Phone.slice(0, 3)} •••• ${e164Phone.slice(-4)}`;
}

function getEmailFieldState(email, touched, apiError) {
  if (apiError) {
    return { error: apiError, supportingText: '' };
  }
  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return touched
      ? { error: 'Email is required.', supportingText: '' }
      : { error: '', supportingText: '' };
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return touched
      ? { error: 'Please enter a valid email address.', supportingText: '' }
      : { error: '', supportingText: '' };
  }
  return { error: '', supportingText: '' };
}

function getPasswordFieldState(password, touched, apiError) {
  if (apiError) {
    return { error: apiError, supportingText: '' };
  }
  if (password.length === 0) {
    return touched
      ? { error: 'Password is required.', supportingText: '' }
      : { error: '', supportingText: '' };
  }
  if (password.length < 6) {
    return touched
      ? { error: 'Password must be at least 6 characters.', supportingText: '' }
      : { error: '', supportingText: '' };
  }
  return { error: '', supportingText: '' };
}

function getOtpFieldState(digits, touched, apiError, infoMessage) {
  if (apiError) {
    return { error: apiError, supportingText: '' };
  }
  const count = digits.filter(Boolean).length;
  if (count === 0) {
    return touched
      ? { error: 'Please enter the 6-digit verification code.', supportingText: '' }
      : { error: '', supportingText: infoMessage || '' };
  }
  if (count < 6) {
    return touched
      ? { error: 'Code must be 6 digits.', supportingText: '' }
      : { error: '', supportingText: '' };
  }
  return { error: '', supportingText: '' };
}

export default function StaffLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const verifyLockRef = useRef(false);
  const disableAutoSubmitRef = useRef(false);

  // Step 1: Email & Password
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [emailApiError, setEmailApiError] = useState('');

  const [password, setPassword] = useState('');
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [passwordApiError, setPasswordApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // Step 2: Staff Phone OTP Dialog
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [pendingStaffId, setPendingStaffId] = useState('');
  const [pendingStaffRole, setPendingStaffRole] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState(EMPTY_OTP);
  const [otpTouched, setOtpTouched] = useState(false);
  const [otpApiError, setOtpApiError] = useState('');
  const [otpInfo, setOtpInfo] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const emailState = getEmailFieldState(email, emailTouched, emailApiError);
  const passwordState = getPasswordFieldState(
    password,
    passwordTouched,
    passwordApiError
  );
  const otpState = getOtpFieldState(otpDigits, otpTouched, otpApiError, otpInfo);

  const isFormValid =
    EMAIL_REGEX.test(email.trim()) && password.length >= 6;

  const resetOtpState = (info = '') => {
    verifyLockRef.current = false;
    disableAutoSubmitRef.current = false;
    setOtpDigits(EMPTY_OTP);
    setOtpTouched(false);
    setOtpApiError('');
    setOtpInfo(info);
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (emailApiError) setEmailApiError('');
    if (passwordApiError) setPasswordApiError('');
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (passwordApiError) setPasswordApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);
    setEmailApiError('');
    setPasswordApiError('');

    if (!isFormValid) return;

    setSigningIn(true);

    // 1. Verify email & password
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (signInError) {
      setSigningIn(false);
      setPasswordApiError(signInError.message);
      return;
    }

    // 2. Fetch active status, role, and mobile number from staff_profile
    const { data: staffProfile, error: profileError } = await supabase
      .from('staff_profile')
      .select('is_active, phone, role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError || !staffProfile) {
      await supabase.auth.signOut();
      setSigningIn(false);
      setEmailApiError('This account is not registered as clinic staff.');
      return;
    }

    if (!staffProfile.is_active) {
      await supabase.auth.signOut();
      setSigningIn(false);
      setEmailApiError(
        'This staff account is inactive. Please contact your clinic administrator.'
      );
      return;
    }

    const normalizedRole = normalizeStaffRole(staffProfile.role);
    if (!getDashboardByRole(normalizedRole)) {
      await supabase.auth.signOut();
      setSigningIn(false);
      setEmailApiError(
        'No valid staff role is assigned to this profile. Contact your administrator.'
      );
      return;
    }

    const formattedPhone = normalizePhone(staffProfile.phone);
    if (!formattedPhone) {
      await supabase.auth.signOut();
      setSigningIn(false);
      setEmailApiError(
        'No valid mobile number is linked to this staff profile. Contact your administrator.'
      );
      return;
    }

    // 3. Send 2FA SMS OTP to the phone number in staff_profile
    const { error: otpError } = await otpClient.auth.signInWithOtp({
      phone: formattedPhone,
    });

    if (otpError) {
      await supabase.auth.signOut();
      setSigningIn(false);
      setEmailApiError(otpError.message);
      return;
    }

    setSigningIn(false);
    setPendingStaffId(data.user.id);
    setPendingStaffRole(normalizedRole);
    setStaffPhone(formattedPhone);
    resetOtpState();
    setResendTimer(60);
    setOtpDialogOpen(true);
  };

  const verifyOtpCode = async (codeToVerify) => {
    if (verifyLockRef.current) return;

    setOtpTouched(true);
    setOtpApiError('');

    if (!/^\d{6}$/.test(codeToVerify)) return;

    verifyLockRef.current = true;
    setVerifyingOtp(true);
    const { error: verifyError } = await otpClient.auth.verifyOtp({
      phone: staffPhone,
      token: codeToVerify,
      type: 'sms',
    });
    verifyLockRef.current = false;
    setVerifyingOtp(false);

    if (verifyError) {
      disableAutoSubmitRef.current = true;
      setOtpApiError(verifyError.message);
      return;
    }

    sessionStorage.setItem('staff_otp_verified', pendingStaffId);
    sessionStorage.setItem('staff_role', pendingStaffRole);

    const roleDashboard = getDashboardByRole(pendingStaffRole);
    const requestedFrom = location.state?.from?.pathname;
    const destination =
      requestedFrom && requestedFrom.startsWith(`/${pendingStaffRole}`)
        ? requestedFrom
        : roleDashboard;

    setOtpDialogOpen(false);
    navigate(destination, { replace: true });
  };

  const handleOtpChange = (nextDigits) => {
    setOtpDigits(nextDigits);
    if (otpApiError) setOtpApiError('');
    if (otpInfo) setOtpInfo('');

    const nextCode = nextDigits.join('');
    if (!disableAutoSubmitRef.current && /^\d{6}$/.test(nextCode)) {
      verifyOtpCode(nextCode);
    }
  };

  const handleVerifyOtp = (e) => {
    e?.preventDefault?.();
    verifyOtpCode(otpDigits.join(''));
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || verifyingOtp) return;
    setOtpApiError('');
    setOtpInfo('');
    setVerifyingOtp(true);

    const { error: resendError } = await otpClient.auth.signInWithOtp({
      phone: staffPhone,
    });
    setVerifyingOtp(false);

    if (resendError) {
      setOtpApiError(resendError.message);
      return;
    }

    resetOtpState('A new 6-digit code was sent via SMS.');
    setResendTimer(60);
  };

  // Cancel revokes the Step 1 session so 2FA cannot be skipped
  const handleCloseOtpDialog = async () => {
    if (verifyingOtp) return;
    setOtpDialogOpen(false);
    resetOtpState();
    setPendingStaffId('');
    setPendingStaffRole('');
    setStaffPhone('');
    sessionStorage.removeItem('staff_otp_verified');
    sessionStorage.removeItem('staff_role');
    await supabase.auth.signOut();
  };

  return (
    <div className="auth-page">
      <div className="auth-top-bar">
        <Link to="/" className="auth-back-link label-lg">
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      </div>

      <main className="auth-container">
        <div className="auth-card">
          <div className="auth-card__header">
            <img
              src={clinicLogo}
              alt="TCM Clinic"
              className="auth-card__logo"
            />
            <span className="auth-badge label-md">Staff Portal</span>
            <h1 className="headline-sm auth-card__title">Staff Sign In</h1>
            <p className="body-md auth-card__subtitle">
              Sign in with your clinic credentials to manage appointments and patient care.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="auth-field">
              <TextField
                id="staff-email"
                type="email"
                label="Clinic Email"
                autoComplete="email"
                value={email}
                onChange={handleEmailChange}
                onBlur={() => setEmailTouched(true)}
                leadingIcon={<i className="fa-regular fa-envelope" aria-hidden="true" />}
                trailingIcon={
                  email && !emailState.error ? (
                    <i className="fa-regular fa-circle-xmark" />
                  ) : undefined
                }
                onTrailingIconClick={() => {
                  setEmail('');
                  setEmailApiError('');
                  setEmailTouched(false);
                }}
                error={emailState.error}
                supportingText={emailState.supportingText}
                disabled={signingIn || otpDialogOpen}
                required
              />
            </div>

            <div className="auth-field">
              <TextField
                id="staff-password"
                type={showPassword ? 'text' : 'password'}
                label="Password"
                autoComplete="current-password"
                value={password}
                onChange={handlePasswordChange}
                onBlur={() => setPasswordTouched(true)}
                leadingIcon={<i className="fa-solid fa-lock" aria-hidden="true" />}
                trailingIcon={
                  <i
                    className={
                      showPassword ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'
                    }
                    aria-hidden="true"
                  />
                }
                onTrailingIconClick={() => setShowPassword((prev) => !prev)}
                error={passwordState.error}
                supportingText={passwordState.supportingText}
                disabled={signingIn || otpDialogOpen}
                required
              />
            </div>

            <Button
              type="submit"
              size="md"
              variant="primary"
              className="auth-submit-btn"
              disabled={signingIn || otpDialogOpen || !isFormValid}
              icon={<i className="fa-solid fa-right-to-bracket" aria-hidden="true" />}
            >
              {signingIn ? 'Verifying Credentials...' : 'Continue'}
            </Button>
          </form>

          <div className="auth-card__footer">
            <span className="body-sm">Looking to book an appointment?</span>
            <Link to="/login" className="auth-staff-link label-lg">
              Patient Login →
            </Link>
          </div>
        </div>
      </main>

      {/* Step 2: Staff Phone 6-Box OTP Dialog */}
      <Dialog
        open={otpDialogOpen}
        onClose={handleCloseOtpDialog}
        closeOnBackdropClick={false}
        icon={<i className="fa-solid fa-shield-halved" aria-hidden="true" />}
        title="Two-Step Verification"
        supportingText={`We sent a 6-digit SMS code to your registered number ${maskPhone(staffPhone)}`}
        cancelLabel="Cancel"
        confirmLabel={verifyingOtp ? 'Verifying...' : 'Verify & Sign In'}
        confirmIcon={<i className="fa-solid fa-check" aria-hidden="true" />}
        onConfirm={handleVerifyOtp}
        loading={verifyingOtp}
      >
        <form onSubmit={handleVerifyOtp} noValidate>
          <OtpInput
            length={6}
            value={otpDigits}
            onChange={handleOtpChange}
            onBlur={() => setOtpTouched(true)}
            error={otpState.error}
            supportingText={otpState.supportingText}
            disabled={verifyingOtp}
            autoFocus
          />
          <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        </form>

        <div className="auth-resend">
          {resendTimer > 0 ? (
            <span className="body-sm auth-resend__wait">
              Resend code in {resendTimer}s
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResendOtp}
              className="auth-text-btn label-lg"
              disabled={verifyingOtp}
            >
              Resend SMS Code
            </button>
          )}
        </div>
      </Dialog>
    </div>
  );
}