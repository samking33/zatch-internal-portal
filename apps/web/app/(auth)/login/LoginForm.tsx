'use client';

import { useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';

import { loginWithPassword } from '../../../lib/api-client';

// Same-origin paths only: '/\\evil.example' starts with '/' but resolves to another host.
const sanitizeRedirectTarget = (value: string | null): string => {
  if (!value?.startsWith('/')) return '/dashboard';
  const url = new URL(value, window.location.origin);
  return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : '/dashboard';
};

export const LoginForm = () => {
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        await loginWithPassword(phone, countryCode, password);
        window.location.assign(sanitizeRedirectTarget(searchParams.get('redirectTo')));
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Sign in failed');
      }
    });
  };

  return (
    <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="login-phone" className="field-label">
          Phone
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={countryCode}
            onChange={(event) => setCountryCode(event.target.value)}
            aria-label="Country code"
            autoComplete="tel-country-code"
            inputMode="tel"
            required
            className="input-base w-16"
          />
          <input
            id="login-phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            autoComplete="tel-national"
            inputMode="numeric"
            required
            className="input-base min-w-0 flex-1"
          />
        </div>
      </div>
      <div>
        <label htmlFor="login-password" className="field-label">
          Password
        </label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
          className="input-base w-full"
        />
      </div>

      {error ? (
        <p role="alert" className="alert-error">
          {error}
        </p>
      ) : null}

      <button type="submit" className="btn-primary w-full" disabled={isPending}>
        {isPending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
};
