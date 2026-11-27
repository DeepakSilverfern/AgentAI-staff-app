import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Brand } from '@/components/layout/brand-mark';
import { AiOrb } from '@/components/voice/ai-orb';
import { LoginForm } from '@/features/auth/components/login-form';
import { safeNext } from '@/lib/session';

export const metadata: Metadata = { title: 'Sign in' };

function Icon({ d }: { d: string }) {
  return (
    <span aria-hidden="true" className="grid h-avatar w-avatar flex-none place-items-center rounded-btn-sm bg-white/10">
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    </span>
  );
}

/**
 * Sign in (mockup onboarding .onb): form on the start side, navy "behind the scenes" panel on the end side from
 * 1024px with the AI orb and three feature rows. The mockup's role picker and demo controls are mockup-only.
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const t = await getTranslations();
  const feats = [
    { d: 'M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3', title: t('login.feat1Title'), body: t('login.feat1Body') },
    { d: 'M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9z', title: t('login.feat2Title'), body: t('login.feat2Body') },
    { d: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9 12l2 2 4-4', title: t('login.feat3Title'), body: t('login.feat3Body') },
  ];
  return (
    <main className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-5 py-7 lg:px-10">
        <Brand name={t('shell.brand')} subtitle={t('app.tagline')} />
        <div className="m-auto flex w-full max-w-[460px] flex-col py-10">
          <span className="font-mono text-eyebrow font-medium uppercase text-primary">{t('shell.portal')}</span>
          <h1 className="mb-1.5 mt-3 text-hero font-extrabold">{t('login.title')}</h1>
          <p className="mb-5.5 text-muted">{t('login.lede')}</p>
          <LoginForm next={safeNext(next)} initialError={error === 'role' ? t('login.roleError') : null} />
        </div>
      </div>
      {/* Mockup .onb-r: navy panel, blue and violet glows, faint grid. Hidden on phones. */}
      <aside
        aria-label={t('login.panelTitle')}
        className="relative m-3.5 hidden flex-col gap-6.5 overflow-hidden rounded-sheet bg-navy px-10 pb-10 pt-14 text-white lg:flex"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px),radial-gradient(700px 420px at 85% 0%,rgba(61,120,255,.45),transparent 60%),radial-gradient(500px 400px at 0% 100%,rgba(123,92,255,.25),transparent 60%)',
          backgroundSize: '32px 32px,32px 32px,auto,auto',
        }}
      >
        <div>
          <span className="font-mono text-eyebrow font-medium uppercase text-navy-label">{t('login.panelEyebrow')}</span>
          <h2 className="mb-3 mt-3 max-w-[560px] text-hero font-extrabold">{t('login.panelTitle')}</h2>
          <p className="max-w-[520px] text-card leading-normal text-navy-mute">{t('login.panelLede')}</p>
        </div>
        <div className="grid min-h-[200px] flex-1 place-items-center">
          <AiOrb size="lg" className="ring-white/10" />
        </div>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {feats.map((f) => (
            <li key={f.title} className="flex items-center gap-3 rounded-inner border border-white/10 bg-white/5 px-3.5 py-3">
              <Icon d={f.d} />
              <span>
                <b className="block text-ui">{f.title}</b>
                <small className="block text-caption text-navy-mute">{f.body}</small>
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </main>
  );
}
