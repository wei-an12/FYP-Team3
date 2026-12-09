import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import Button from '../components/Button';
import TextField from '../components/TextField';
import clinicLogo from '../assets/logo-horizontal.svg';
import './Auth.css';

const COUNTRY_CODE = '+65';

function getPhoneFieldState(digits, touched, apiError) {
  if (apiError) {
    return { error: apiError, supportingText: '' };
  }
  if (digits.length === 0) {
    return touched
      ? { error: 'Mobile number is required.', supportingText: '' }
      : { error: '', supportingText: '*Required' };
  }
  if (!/^[89]/.test(digits)) {
    return {
      error: 'Please enter a valid number.',
      supportingText: '',
    };
  }
  if (digits.length < 8) {
    return touched
      ? { error: 'Please enter a valid number.', supportingText: '' }
      : { error: '', supportingText: '' };
  }
  return { error: '', supportingText: '' };
}

function getOtpFieldState(code, touched, apiError, infoMessage) {
  if (apiError) {
    return { error: apiError, supportingText: '' };
  }
  if (code.length === 0) {
    return touched
      ? { error: 'Please enter the 6-digit verification code.', supportingText: '' }
      : {
          error: '',
          supportingText: infoMessage || '',
        };
  }
  if (code.length < 6) {
    return touched
      ? { error: `Code must be 6 digits.`, supportingText: '' }
      : { error: '', supportingText: `` };
  }
  return { error: '', supportingText: '' };
}

export default function PatientLogin() {
  const navigate = useNavigate();

  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [phoneApiError, setPhoneApiError] = useState('');

  const [fullPhone, setFullPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpTouched, setOtpTouched] = useState(false);
  const [otpApiError, setOtpApiError] = useState('');
  const [otpInfo, setOtpInfo] = useState('');

  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Countdown timer for resending SMS
  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const phoneState = getPhoneFieldState(phoneInput, phoneTouched, phoneApiError);
  const otpState = getOtpFieldState(otp, otpTouched, otpApiError, otpInfo);
  const isPhoneValid = /^[89]\d{7}$/.test(phoneInput);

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
    setLoading(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: formatted,
    });
    setLoading(false);

    if (otpError) {
      setPhoneApiError(otpError.message);
      return;
    }

    setFullPhone(formatted);
    setOtp('');
    setOtpTouched(false);
    setOtpApiError('');
    setOtpInfo('');
    setResendTimer(60);
    setStep('otp');
  };

  const handleOtpChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(digitsOnly);
    if (otpApiError) setOtpApiError('');
    if (otpInfo) setOtpInfo('');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setOtpTouched(true);
    setOtpApiError('');

    if (otp.length !== 6) return;

    setLoading(true);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      phone: fullPhone,
      token: otp,
      type: 'sms',
    });
    setLoading(false);

    if (verifyError) {
      setOtpApiError(verifyError.message);
      return;
    }

    navigate('/dashboard');
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || loading) return;
    setOtpApiError('');
    setOtpInfo('');
    setLoading(true);

    const { error: resendError } = await supabase.auth.signInWithOtp({
      phone: fullPhone,
    });
    setLoading(false);

    if (resendError) {
      setOtpApiError(resendError.message);
      return;
    }

    setOtp('');
    setOtpTouched(false);
    setOtpInfo('A new 6-digit code was sent via SMS.');
    setResendTimer(60);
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
            <h1 className="headline-sm auth-card__title">
              {step === 'phone' ? 'Sign In or Register' : 'Verify Your Number'}
            </h1>
            <p className="body-md auth-card__subtitle">
              {step === 'phone'
                ? 'Enter your mobile number to receive a one-time SMS verification code.'
                : `We sent a 6-digit SMS code to ${fullPhone}`}
            </p>
          </div>

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="auth-form" noValidate>
              <div className="auth-field">
                <TextField
                  id="patient-phone"
                  type="tel"
                  label="Mobile Number*"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phoneInput}
                  onChange={handlePhoneChange}
                  onBlur={() => setPhoneTouched(true)}
                  leadingIcon={COUNTRY_CODE}
                  trailingIcon={
                    phoneInput && !phoneState.error ? (
                      <i className="fa-regular fa-circle-xmark" />
                    ) : undefined
                  }
                  onTrailingIconClick={() => {
                    setPhoneInput('');
                    setPhoneApiError('');
                    setPhoneTouched(false);
                  }}
                  error={phoneState.error}
                  supportingText={phoneState.supportingText}
                  disabled={loading}
                  required
                />
              </div>

              <Button
                type="submit"
                size="md"
                variant="primary"
                className="auth-submit-btn"
                disabled={loading || !isPhoneValid}
                icon={<i className="fa-solid fa-comment-sms" aria-hidden="true" />}
              >
                {loading ? 'Sending Code...' : 'Send OTP Code'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="auth-form" noValidate>
              <div className="auth-field">
                <div className="auth-label-row">
                  <span className="label-md auth-hint">Didn&apos;t get it?</span>
                  <button
                    type="button"
                    className="auth-text-btn label-md"
                    onClick={() => {
                      setStep('phone');
                      setOtp('');
                      setOtpTouched(false);
                      setOtpApiError('');
                      setOtpInfo('');
                    }}
                    disabled={loading}
                  >
                    Change number
                  </button>
                </div>

                <TextField
                  id="otp-code"
                  type="text"
                  label="6-Digit OTP Code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={handleOtpChange}
                  onBlur={() => setOtpTouched(true)}
                  error={otpState.error}
                  supportingText={otpState.supportingText}
                  className="auth-otp-field"
                  disabled={loading}
                  autoFocus
                  required
                />
              </div>

              <Button
                type="submit"
                size="md"
                variant="primary"
                className="auth-submit-btn"
                disabled={loading || otp.length !== 6}
                icon={<i className="fa-solid fa-check" aria-hidden="true" />}
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </Button>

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
                    disabled={loading}
                  >
                    Resend SMS Code
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="auth-card__footer">
            <span className="body-sm">Clinic physician or receptionist?</span>
            <Link to="/staff/login" className="auth-staff-link label-lg">
              Staff Login →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}