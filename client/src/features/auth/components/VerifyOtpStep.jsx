// Registration ka doosra qadam: email par aaya 4 digit code yahan daalna hai.
// - Code poora hote hi khud verify hota hai (button bhi hai).
// - Ghalat code: error + hilta hua dibba, dibbe saaf, dobara try.
// - "Resend" 60 second ke baad (server bhi yahi cooldown lagata hai).
// - "Change email": details wale qadam par wapas.
// Kamyab verify par account ban chuka hota hai; parent ko accessToken milta hai (login abhi poora nahi hota, welcome animation ke baad).

import { useEffect, useState } from 'react';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { useRegisterResendMutation, useRegisterVerifyMutation } from '../../../api/authApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import Button from '../../../components/ui/Button.jsx';
import OtpInput, { OTP_LENGTH } from './OtpInput.jsx';

// ab***@gmail.com
function maskEmail(email) {
  const [local, domain] = email.split('@');
  return `${local.slice(0, 2)}${'*'.repeat(Math.max(local.length - 2, 1))}@${domain}`;
}

export default function VerifyOtpStep({ email, initialCooldown, onVerified, onBack }) {
  const [verify, { isLoading: isVerifying }] = useRegisterVerifyMutation();
  const [resend, { isLoading: isResending }] = useRegisterResendMutation();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  const [cooldown, setCooldown] = useState(initialCooldown);

  // Resend ka countdown: har second ek kam
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const submit = async (value) => {
    if (value.length !== OTP_LENGTH || isVerifying) return;
    setError('');
    setInfo('');
    try {
      const { accessToken } = await verify({ email, otp: value }).unwrap();
      onVerified(accessToken);
    } catch (verifyError) {
      setError(getErrorMessage(verifyError));
      setCode('');
      setShakeKey((key) => key + 1);
      setFocusKey((key) => key + 1);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    try {
      const result = await resend({ email }).unwrap();
      setCode('');
      setCooldown(result.resendAfterSeconds);
      setInfo('A new code has been sent.');
      setFocusKey((key) => key + 1);
    } catch (resendError) {
      // Server ne "itne second ruko" kaha ho to countdown wahi se
      const wait = resendError?.data?.details?.retryAfterSeconds;
      if (wait) setCooldown(wait);
      setError(getErrorMessage(resendError));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-3 text-sm text-slate-600">
          We sent a 4-digit code to <span className="font-medium text-slate-900">{maskEmail(email)}</span>. It expires
          in 10 minutes.
        </p>
      </div>

      <div key={shakeKey} className={error ? 'bp-shake' : undefined}>
        <OtpInput
          value={code}
          onChange={setCode}
          onComplete={submit}
          disabled={isVerifying}
          invalid={Boolean(error)}
          focusKey={focusKey}
        />
      </div>

      <div className="min-h-5 text-center text-sm" aria-live="polite">
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}
        {!error && info && <p className="text-emerald-600">{info}</p>}
      </div>

      <Button
        className="w-full"
        loading={isVerifying}
        disabled={code.length !== OTP_LENGTH}
        onClick={() => submit(code)}
      >
        Verify and continue
      </Button>

      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Change email
        </button>
        {cooldown > 0 ? (
          <span className="text-slate-500">Resend code in {cooldown}s</span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="font-medium text-brand-600 hover:text-brand-700 disabled:opacity-60"
          >
            {isResending ? 'Sending…' : 'Resend code'}
          </button>
        )}
      </div>
    </div>
  );
}
