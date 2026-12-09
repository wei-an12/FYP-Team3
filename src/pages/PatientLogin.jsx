import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import Button from '../components/Button';
import TextField from '../components/TextField';
import Dialog from '../components/Dialog';
import OtpInput from '../components/OtpInput';
import clinicLogo from '../assets/logo-horizontal.svg';
import './Auth.css';

const COUNTRY_CODE = '+65';
const CLINIC_PHONE = '+65 6123 4567';
const EMPTY_OTP = ['', '', '', '', '', ''];

function getPhoneError(digits, touched, apiError) {
  if (apiError) return apiError;
  if (digits.length === 0) return touched ? 'Mobile number is required.' : '';
  if (!/^[89]/.test(digits)) return 'Please enter a valid number.';
  if (digits.length < 8) return touched ? 'Please enter a valid number.' : '';
  return '';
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

export default function PatientLogin() {
  const navigate = useNavigate();
  const verifyLockRef = useRef(false);
  const disableAutoSubmitRef = useRef(false);

  const [phoneInput, setPhoneInput] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [phoneApiError, setPhoneApiError] = useState('');

  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [fullPhone, setFullPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState(EMPTY_OTP);
  const [otpTouched, setOtpTouched] = useState(false);
  const [otpApiError, setOtpApiError] = useState('');
  const [otpInfo, setOtpInfo] = useState('');

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const phoneError = getPhoneError(phoneInput, phoneTouched, phoneApiError);
  const otpState = getOtpFieldState(otpDigits, otpTouched, otpApiError, otpInfo);
  const isPhoneValid = /^[89]\d{7}$/.test(phoneInput);

  const resetOtpState = (info = '') => {
    verifyLockRef.current = false;
    disableAutoSubmitRef.current = false;
    setOtpDigits(EMPTY_OTP);
    setOtpTouched(false);
    setOtpApiError('');
    setOtpInfo(info);
  };

  const handlePhoneChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 8);
    setPhoneInput(digitsOnly);
    if (phoneApiError) setPhoneApiError('');
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setPhoneTouched(true);
    setPhoneApiError('');

    if (!isPhoneValid) return;

    const formatted = `${COUNTRY_CODE}${phoneInput}`;
    setSendingOtp(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: formatted,
    });
    setSendingOtp(false);

    if (otpError) {
      setPhoneApiError(otpError.message);
      return;
    }

    setFullPhone(formatted);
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
    const { error: verifyError } = await supabase.auth.verifyOtp({
      phone: fullPhone,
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

    setOtpDialogOpen(false);
    navigate('/patient/dashboard');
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

    const { error: resendError } = await supabase.auth.signInWithOtp({
      phone: fullPhone,
    });
    setVerifyingOtp(false);

    if (resendError) {
      setOtpApiError(resendError.message);
      return;
    }

    resetOtpState('A new 6-digit code was sent via SMS.');
    setResendTimer(60);
  };

  const handleCloseOtpDialog = () => {
    if (verifyingOtp) return;
    setOtpDialogOpen(false);
    resetOtpState();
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
            <span className="auth-badge label-md">Patient Portal</span>
            <h1 className="headline-sm auth-card__title">Sign In or Register</h1>
            <p className="body-md auth-card__subtitle">
              Enter your mobile number to receive a one-time SMS verification code.
            </p>
          </div>

          <form onSubmit={handleSendOtp} className="auth-form" noValidate>
            <div className="auth-field">
              <TextField
                id="patient-phone"
                type="tel"
                label="Mobile Number"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phoneInput}
                onChange={handlePhoneChange}
                onBlur={() => setPhoneTouched(true)}
                leadingIcon={COUNTRY_CODE}
                trailingIcon={
                  phoneInput && !phoneError ? (
                    <i className="fa-regular fa-circle-xmark" />
                  ) : undefined
                }
                onTrailingIconClick={() => {
                  setPhoneInput('');
                  setPhoneApiError('');
                  setPhoneTouched(false);
                }}
                error={phoneError}
                disabled={sendingOtp}
                required
              />
            </div>

            <Button
              type="submit"
              size="md"
              variant="primary"
              className="auth-submit-btn"
              disabled={sendingOtp || !isPhoneValid}
              icon={<i className="fa-solid fa-comment-sms" aria-hidden="true" />}
            >
              {sendingOtp ? 'Sending Code...' : 'Send OTP Code'}
            </Button>
          </form>

          <div className="auth-card__footer">
            <span className="body-sm">Changed number? Contact clinic</span>
            <span className="auth-clinic-phone label-lg">
              <i className="fa-solid fa-phone" aria-hidden="true" />
              <span>{CLINIC_PHONE}</span>
            </span>
          </div>
        </div>
      </main>

      <Dialog
        open={otpDialogOpen}
        onClose={handleCloseOtpDialog}
        closeOnBackdropClick={false}
        icon={<i className="fa-solid fa-shield-halved" aria-hidden="true" />}
        title="Verify Your Number"
        supportingText={`We sent a 6-digit SMS code to ${fullPhone}`}
        cancelLabel="Change Number"
        confirmLabel={verifyingOtp ? 'Verifying...' : 'Verify & Continue'}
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