// Login page. Email + password server ko jata hai (POST /auth/login). Kamyab hone par GuestRoute khud user ko
// andar bhej deta hai (jahan se aaya tha wahan, warna dashboard), isliye yahan navigate nahi karna parta.
// Server ka error (jaise 'Invalid email or password') form ke upar dikhta hai; ghalat password aur ghalat email ka
// message jaan boojh kar ek jaisa hai, taake koi email ka andaza na laga sake.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLoginMutation } from '../../../api/authApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import AuthLayout from '../../../components/layout/AuthLayout.jsx';
import Button from '../../../components/ui/Button.jsx';
import Input from '../../../components/ui/Input.jsx';

// Sirf yahan check hota hai ke khali na ho; asli rules (password ki length wagera) server check karta hai.
const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const [login, { isLoading }] = useLoginMutation();
  const [formError, setFormError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = async (values) => {
    setFormError('');
    try {
      await login(values).unwrap();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Welcome back. Sign in to manage your business."
      footer={
        <>
          New to BizPilot?{' '}
          <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" loading={isLoading} className="w-full">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
