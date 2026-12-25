// Register page, 3 qadam:
//   1. details   : business ka naam, apna naam, email, password -> server OTP email karta hai (POST /auth/register)
//   2. otp       : email par aaya 4 digit code daalo -> account ban jata hai (POST /auth/register/verify)
//   3. welcome   : poori screen welcome animation, phir login poora hota hai aur dashboard khulta hai
// Zaroori: verify ke baad login (accessToken ko slice mein rakhna) animation KHATAM hone par hota hai. Pehle karte to
// GuestRoute user ko foran dashboard bhej deta aur animation kat jaati. Cookie verify par hi lag chuki hoti hai,
// isliye animation ke beech page refresh bhi ho jaye to user login hi rahega.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { useCompleteRegistrationMutation, useRegisterStartMutation } from '../../../api/authApi.js';
import { getErrorMessage, getFieldErrors } from '../../../api/helpers.js';
import AuthLayout from '../../../components/layout/AuthLayout.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';
import VerifyOtpStep from '../components/VerifyOtpStep.jsx';
import WelcomeScreen from '../components/WelcomeScreen.jsx';

const registerSchema = z
  .object({
    organizationName: z.string().trim().min(1, 'Business name is required').max(120),
    name: z.string().trim().min(1, 'Your name is required').max(120),
    email: z.email('Enter a valid email address'),
    password: z.string().min(12, 'Password must be at least 12 characters').max(128),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

// Server in fields ko jaanta hai (confirmPassword nahi)
const SERVER_FIELDS = ['organizationName', 'name', 'email', 'password'];

export default function RegisterPage() {
  const navigate = useNavigate();
  const [startRegistration, { isLoading }] = useRegisterStartMutation();
  const [completeRegistration] = useCompleteRegistrationMutation();
  const [step, setStep] = useState('details'); // 'details' | 'otp' | 'welcome'
  const [otpInfo, setOtpInfo] = useState(null); // { email, resendAfterSeconds }
  const [accessToken, setAccessToken] = useState('');
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { organizationName: '', name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ confirmPassword: _confirm, ...details }) => {
    setFormError('');
    try {
      const result = await startRegistration(details).unwrap();
      setOtpInfo({ email: result.email, resendAfterSeconds: result.resendAfterSeconds });
      setStep('otp');
    } catch (error) {
      // Field wale errors us field ke neeche, baqi sab form ke upar
      const fieldErrors = Object.entries(getFieldErrors(error)).filter(([field]) => SERVER_FIELDS.includes(field));
      fieldErrors.forEach(([field, message]) => setError(field, { message }));
      if (fieldErrors.length === 0) setFormError(getErrorMessage(error));
    }
  };

  // Animation khatam: ab asli login (token + profile) karo aur dashboard par jao
  const finishWelcome = async () => {
    try {
      await completeRegistration(accessToken).unwrap();
      navigate('/', { replace: true });
    } catch {
      toast.error('Your account is ready. Please sign in to continue.');
      navigate('/login', { replace: true });
    }
  };

  if (step === 'welcome') {
    const { name, organizationName } = getValues();
    return <WelcomeScreen name={name} organizationName={organizationName} onDone={finishWelcome} />;
  }

  if (step === 'otp') {
    return (
      <AuthLayout
        title="Verify your email"
        subtitle="One quick step to keep your account secure."
        footer={
          <>
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
              Sign in
            </Link>
          </>
        }
      >
        <VerifyOtpStep
          email={otpInfo.email}
          initialCooldown={otpInfo.resendAfterSeconds}
          onBack={() => setStep('details')}
          onVerified={(token) => {
            setAccessToken(token);
            setStep('welcome');
          }}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Set up your business. We will email you a 4-digit code to verify."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
        {formError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Business name"
            autoComplete="organization"
            error={errors.organizationName?.message}
            {...register('organizationName')}
          />
          <Input label="Your name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        </div>
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            hint="At least 12 characters"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>
        <Button type="submit" loading={isLoading} className="w-full">
          Send verification code
        </Button>
      </form>
    </AuthLayout>
  );
}
