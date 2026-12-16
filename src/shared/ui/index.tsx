import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n';
import styles from './ui.module.css';

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

/* ---------- Button ---------- */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'icon';
}
export function Button({ variant = 'primary', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(styles.btn, variant !== 'primary' && styles[variant], className)}
      {...rest}
    />
  );
}

/* ---------- Field-обёртка и контролы ---------- */
interface FieldProps {
  label?: string;
  error?: string;
  required?: boolean;
}
function Field({
  label,
  error,
  required,
  id,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={id} className={styles.label}>
          {label}
          {required && (
            <span className={styles.req} aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error && (
        <span id={`${id}-err`} role="alert" className={styles.err}>
          {error}
        </span>
      )}
    </div>
  );
}
export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & FieldProps
>(function Input({ label, error, required, ...rest }, ref) {
  const id = useId();
  return (
    <Field label={label} error={error} required={required} id={id}>
      <input
        ref={ref}
        id={id}
        className={styles.ctl}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        {...rest}
      />
    </Field>
  );
});
export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & FieldProps
>(function Select({ label, error, required, ...rest }, ref) {
  const id = useId();
  return (
    <Field label={label} error={error} required={required} id={id}>
      <select ref={ref} id={id} className={styles.ctl} aria-invalid={!!error} {...rest} />
    </Field>
  );
});
export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps
>(function Textarea({ label, error, required, ...rest }, ref) {
  const id = useId();
  return (
    <Field label={label} error={error} required={required} id={id}>
      <textarea
        ref={ref}
        id={id}
        rows={3}
        className={styles.ctl}
        aria-invalid={!!error}
        {...rest}
      />
    </Field>
  );
});

/** Числовое поле: хранит текст локально, наружу отдаёт число (пустое → 0), чтобы можно было стирать и печатать. */
export function NumInput({
  value,
  onChange,
  ...rest
}: { value: number; onChange: (n: number) => void } & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange'
> &
  FieldProps) {
  const [text, setText] = useState(String(value));
  // Если значение изменили снаружи — показываем его, иначе сохраняем набранный текст (пустое поле, «1.»).
  const shown = Number(text || 0) === value ? text : String(value);
  return (
    <Input
      type="number"
      inputMode="decimal"
      value={shown}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value === '' ? 0 : Number(e.target.value));
      }}
      {...rest}
    />
  );
}

/* ---------- Card, Badge, EmptyState ---------- */
export function Card({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx(styles.card, className)} {...rest} />;
}
export function Badge({
  color,
  background,
  children,
}: {
  color?: string;
  background?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={styles.badge}
      style={{ color, background: background ?? 'var(--c-primary-soft)' }}
    >
      {children}
    </span>
  );
}
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className={styles.empty}>
      <strong>{title}</strong>
      {hint}
    </div>
  );
}

/* ---------- Modal с фокус-трапом ---------- */
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}
export function Modal({ open, onClose, title, children, footer, wide }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const first =
      ref.current?.querySelector<HTMLElement>('input,select,textarea') ??
      ref.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? ref.current)?.focus();
    return () => prev?.focus?.();
  }, [open]);
  if (!open) return null;
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    e.stopPropagation(); // вложенные модалки всплывают по React-дереву
    const els = [...(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    if (!els.length) {
      e.preventDefault();
      return;
    }
    const a = els[0],
      z = els[els.length - 1];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === ref.current)) {
      e.preventDefault();
      z.focus();
    } else if (!e.shiftKey && document.activeElement === z) {
      e.preventDefault();
      a.focus();
    }
  };
  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(styles.dialog, wide && styles.wide)}
        onKeyDown={onKeyDown}
      >
        <div className={styles.head}>
          <h2 id={titleId}>{title}</h2>
          <Button variant="icon" aria-label={t('common.close')} onClick={onClose}>
            ×
          </Button>
        </div>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.foot}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel ?? t('common.ok')}
          </Button>
        </>
      }
    >
      <p>{message}</p>
    </Modal>
  );
}

/* ---------- Toast ---------- */
export function ToastHost({ toasts }: { toasts: { id: number; text: string; error?: boolean }[] }) {
  return (
    <div className={styles.toasts} role="status" aria-live="polite">
      {toasts.map((x) => (
        <div key={x.id} className={cx(styles.toast, x.error && styles.toastErr)}>
          {x.text}
        </div>
      ))}
    </div>
  );
}

/* ---------- SearchBox, Segmented, Chip, Switch ---------- */
export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="search"
      className={styles.ctl}
      value={value}
      placeholder={placeholder ?? t('common.search')}
      aria-label={placeholder ?? t('common.search')}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className={styles.seg} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={styles.segBtn}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function Chip({
  pressed,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return <button type="button" className={styles.chip} aria-pressed={pressed} {...rest} />;
}
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className={styles.sw}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={styles.track}
        onClick={() => onChange(!checked)}
      >
        <span className={styles.knob} />
      </button>
      <span>{label}</span>
    </label>
  );
}

/* ---------- FAB «+» ---------- */
export function Fab({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className={`${styles.fab} no-print`} aria-label={label} onClick={onClick}>
      +
    </button>
  );
}
