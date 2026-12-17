import { Button, Card, Input, Segmented, Switch } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { useConfirm, useToast } from '@/shared/hooks';
import { useData } from '@/store/stores';
import { useAuth } from '@/store/auth';
import { supabase } from '@/store/supabase';
import type { Currency } from '@/shared/types';

export default function SettingsPage() {
  const { settings, saveSettings, exportJson, resetAll } = useData();
  const toast = useToast();
  const { user, signOut } = useAuth();
  const { confirm, dialog } = useConfirm();
  const handleExport = async () => {
    const url = URL.createObjectURL(new Blob([await exportJson()], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `craftbook-${new Date().toISOString().slice(0, 10)}.json`,
    });
    a.click();
    URL.revokeObjectURL(url);
  };
  const handleReset = async () => {
    if (
      !(await confirm({
        title: t('settings.reset'),
        message: t('settings.resetAsk'),
        danger: true,
        confirmLabel: t('settings.resetDo'),
      }))
    )
      return;
    await resetAll();
    toast(t('settings.resetDone'));
  };
  return (
    <div className="stack">
      {dialog}
      {supabase && user && (
        <Card className="stack">
          <h2 style={{ margin: 0, fontSize: 18 }}>{t('auth.account')}</h2>
          <span className="muted" data-testid="account-email">
            {user.email}
          </span>
          <Button variant="ghost" onClick={() => void signOut()}>
            {t('auth.signOut')}
          </Button>
        </Card>
      )}
      <Card className="stack">
        <h2 style={{ margin: 0, fontSize: 18 }}>{t('settings.profile')}</h2>
        <Input
          label={t('settings.masterName')}
          value={settings.masterName}
          onChange={(e) => void saveSettings({ masterName: e.target.value })}
        />
        <Segmented<Currency>
          label={t('settings.currency')}
          value={settings.currency}
          onChange={(currency) => void saveSettings({ currency })}
          options={[
            { value: 'Br', label: 'Br' },
            { value: '₽', label: '₽' },
            { value: '$', label: '$' },
            { value: '€', label: '€' },
          ]}
        />
      </Card>
      <Card className="stack">
        <h2 style={{ margin: 0, fontSize: 18 }}>{t('settings.notifications')}</h2>
        <Switch
          label={t('settings.notifDeadlines')}
          checked={settings.notifDeadlines}
          onChange={(v) => void saveSettings({ notifDeadlines: v })}
        />
        <Switch
          label={t('settings.notifNewOrders')}
          checked={settings.notifNewOrders}
          onChange={(v) => void saveSettings({ notifNewOrders: v })}
        />
        <p className="muted" style={{ margin: 0 }}>
          {t('settings.notifNote')}
        </p>
      </Card>
      <Card className="stack">
        <h2 style={{ margin: 0, fontSize: 18 }}>{t('settings.data')}</h2>
        <Button variant="ghost" onClick={handleExport}>
          {t('settings.export')}
        </Button>
        <Button variant="danger" onClick={handleReset}>
          {t('settings.reset')}
        </Button>
      </Card>
    </div>
  );
}
