import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import OtpModal from '../../components/modals/OtpModal';
import Tag from '../../components/ui/Tag';
import clinicLogo from '../../assets/logo-horizontal.svg';
import './Auth.css';

const COUNTRY_CODE = '+65';
const CLINIC_PHONE = '+65 6123 4567';
const EMPTY_OTP = ['', '', '', '', '', ''];
const BLOCKED_MESSAGE =
  'Your account has been blocked. Please contact the clinic.';

function isBannedError(error) {
  const msg = String(error?.message || '').toLowerCase();
  return error?.code === 'user_banned' || msg.includes('banned');
}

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
  const location = useLocation();
  const verifyLockRef = useRef(false);
  const disableAutoSubmitRef = useRef(false);

  const [phoneInput, setPhoneInput] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [phoneApiError, setPhoneApiError] = useState(() =>
    location.state?.blocked ? BLOCKED_MESSAGE : ''
  );

  const [otpModalOpen, setotpModalOpen] = useState(false);
  const [fullPhone, setFullPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState(EMPTY_OTP);
  const [otpTouched, setOtpTouched] = useState(false);
  const [otpApiError, setOtpApiError] = useState('');
  const [otpInfo, setOtpInfo] = useState('');

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (location.state?.blocked) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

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
      setPhoneApiError(
        isBannedError(otpError) ? BLOCKED_MESSAGE : otpError.message
      );
      return;
    }

    setFullPhone(formatted);
    resetOtpState();
    setResendTimer(60);
    setotpModalOpen(true);
  };

  const verifyOtpCode = async (codeToVerify) => {
    if (verifyLockRef.current) return;

    setOtpTouched(true);
    setOtpApiError('');

    if (!/^\d{6}$/.test(codeToVerify)) return;

    verifyLockRef.current = true;
    setVerifyingOtp(true);

    try {
      const { data: verifyData, error: verifyError } =
        await supabase.auth.verifyOtp({
          phone: fullPhone,
          token: codeToVerify,
          type: 'sms',
        });

      if (verifyError) {
        if (isBannedError(verifyError)) {
          setotpModalOpen(false);
          resetOtpState();
          setPhoneApiError(BLOCKED_MESSAGE);
          return;
        }
        disableAutoSubmitRef.current = true;
        setOtpApiError(verifyError.message);
        return;
      }

      const userId = verifyData?.user?.id;
      if (!userId) {
        disableAutoSubmitRef.current = true;
        setOtpApiError('Could not verify your account. Please try again.');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('patient_profile')
        .select('is_active')
        .eq('id', userId)
        .maybeSingle();

      if (profileError) {
        await supabase.auth.signOut();
        disableAutoSubmitRef.current = true;
        setOtpApiError('Could not check account status. Please try again.');
        return;
      }

      if (profile && !profile.is_active) {
        await supabase.auth.signOut();
        setotpModalOpen(false);
        resetOtpState();
        setPhoneApiError(BLOCKED_MESSAGE);
        return;
      }

      setotpModalOpen(false);
      navigate('/patient/dashboard', { replace: true });
    } finally {
      verifyLockRef.current = false;
      setVerifyingOtp(false);
    }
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
      if (isBannedError(resendError)) {
        setotpModalOpen(false);
        resetOtpState();
        setPhoneApiError(BLOCKED_MESSAGE);
        return;
      }
      setOtpApiError(resendError.message);
      return;
    }

    resetOtpState('A new 6-digit code was sent via SMS.');
    setResendTimer(60);
  };

  const handleCloseOtpDialog = () => {
    if (verifyingOtp) return;
    setotpModalOpen(false);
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
            <Tag color="secondary" size="md" shape="pill" className="auth-badge">
              Patient Portal
            </Tag>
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
                placeholder="9123 4567"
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
              variant="filled"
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

      <OtpModal
        open={otpModalOpen}
        onClose={handleCloseOtpDialog}
        title="Verify Your Number"
        subtitle={
          <>
            We sent a 6-digit SMS code to
            <br />
            {fullPhone}
          </>
        }
        length={6}
        value={otpDigits}
        onChange={handleOtpChange}
        onBlur={() => setOtpTouched(true)}
        error={otpState.error}
        supportingText={otpState.supportingText}
        resendTimer={resendTimer}
        onResend={handleResendOtp}
        cancelLabel="Change Number"
        confirmLabel={verifyingOtp ? 'Verifying...' : 'Verify & Continue'}
        onConfirm={handleVerifyOtp}
        loading={verifyingOtp}
      />
    </div>
  );
}