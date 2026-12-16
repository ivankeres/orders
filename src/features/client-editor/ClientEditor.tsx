import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button, Input, Modal, Textarea } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { calcOrder } from '@/shared/lib/calc';
import { fmtDate } from '@/shared/lib/format';
import { useConfirm, useToast } from '@/shared/hooks';
import { InUseError, useData } from '@/store/stores';
import type { Client } from '@/shared/types';
import { StatusBadge } from '@/entities/order/ui';
import { useMoney } from '@/entities/settings/model';

const schema = z.object({
  name: z.string().trim().min(1, t('err.required')),
  phone: z.string().optional(),
  contact: z.string().optional(),
  note: z.string().optional(),
});
type Form = z.infer<typeof schema>;

export interface ClientEditorProps {
  open: boolean;
  clientId?: string | null;
  onClose: () => void;
  onSaved?: (c: Client) => void;
}

export function ClientEditor({ open, clientId, onClose, onSaved }: ClientEditorProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={clientId ? t('client.edit') : t('client.new')}
      footer={<Footer clientId={clientId} onClose={onClose} />}
    >
      <Body key={clientId ?? 'new'} clientId={clientId} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

function Footer({ clientId, onClose }: { clientId?: string | null; onClose: () => void }) {
  const removeClient = useData((s) => s.removeClient);
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const handleDelete = async () => {
    if (
      !clientId ||
      !(await confirm({
        title: t('client.delete'),
        message: t('client.deleteAsk'),
        danger: true,
        confirmLabel: t('common.delete'),
      }))
    )
      return;
    try {
      await removeClient(clientId);
      toast(t('client.deleted'));
      onClose();
    } catch (e) {
      toast(e instanceof InUseError ? t('client.inUse') : String(e), true);
    }
  };
  return (
    <>
      {dialog}
      {clientId && (
        <Button variant="danger" onClick={handleDelete}>
          {t('common.delete')}
        </Button>
      )}
      <Button type="submit" form="client-form">
        {t('common.save')}
      </Button>
    </>
  );
}

function Body({ clientId, onClose, onSaved }: Omit<ClientEditorProps, 'open'>) {
  const { clients, orders, products, saveClient } = useData();
  const money = useMoney();
  const navigate = useNavigate();
  const toast = useToast();
  const existing = clients.find((c) => c.id === clientId);
  const history = orders
    .filter((o) => o.client_id === clientId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: existing?.name ?? '',
      phone: existing?.phone ?? '',
      contact: existing?.contact ?? '',
      note: existing?.note ?? '',
    },
  });
  const submit = handleSubmit(async (v) => {
    const saved = await saveClient({ ...existing, ...v });
    toast(t('common.saved'));
    onSaved?.(saved);
    onClose();
  });
  return (
    <div className="stack">
      <form id="client-form" className="stack" onSubmit={submit} noValidate>
        <Input
          label={t('client.name')}
          required
          error={errors.name?.message}
          {...register('name')}
        />
        <Input label={t('client.phone')} type="tel" {...register('phone')} />
        <Input label={t('client.contact')} {...register('contact')} />
        <Textarea label={t('client.note')} {...register('note')} />
      </form>
      {existing && (
        <section aria-label={t('client.history')}>
          <h3>{t('client.history')}</h3>
          {history.length === 0 ? (
            <p className="muted">{t('client.noOrders')}</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="stack">
              {history.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    className="row"
                    style={{
                      width: '100%',
                      background: 'none',
                      border: '1px solid var(--c-border)',
                      borderRadius: 8,
                      padding: 10,
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      onClose();
                      navigate(`/orders?open=${o.id}`);
                    }}
                  >
                    <b>№{o.number}</b>
                    <span className="muted grow" style={{ textAlign: 'left' }}>
                      {fmtDate(o.created_at)}
                    </span>
                    <StatusBadge status={o.status} />
                    <b>{money(calcOrder(o, products).total)}</b>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
