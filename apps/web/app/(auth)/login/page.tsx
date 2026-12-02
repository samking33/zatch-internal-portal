import { Suspense } from 'react';
import Image from 'next/image';

import { LoginForm } from './LoginForm';

const LoginPage = () => (
  <main className="flex min-h-screen items-center justify-center bg-page px-4 py-8">
    <section className="card-shell w-full max-w-sm p-6">
      <Image src="/zatch-logo.png" alt="Zatch" width={40} height={40} className="h-10 w-10 rounded-lg" priority />
      <h1 className="mt-4 text-xl font-semibold text-primary">Sign in</h1>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </section>
  </main>
);

export default LoginPage;
