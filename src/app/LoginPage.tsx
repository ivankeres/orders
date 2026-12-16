import { useState, type FormEvent } from 'react';
import { Button, Card, Input } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { useAuth } from '@/store/auth';

export function LoginPage() {
  const signIn = useAuth((s) => s.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError((await signIn(email.trim(), password)) ? '' : t('auth.error'));
    setBusy(false);
  };
  return (
    <main style={{ maxWidth: 380, margin: '10vh auto', padding: 16 }}>
      <Card>
        <form className="stack" onSubmit={submit}>
          <h1 style={{ margin: 0, fontSize: 24 }}>{t('app.name')}</h1>
          <p className="muted" style={{ margin: 0 }}>
            {t('auth.hint')}
          </p>
          <Input
            label={t('auth.email')}
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label={t('auth.password')}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
          />
          <Button type="submit" disabled={busy}>
            {t('auth.signIn')}
          </Button>
        </form>
      </Card>
    </main>
  );
}
