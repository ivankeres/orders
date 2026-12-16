import { useEffect, useState } from 'react';
import { create } from 'zustand';

interface ToastState {
  toasts: { id: number; text: string; error?: boolean }[];
  push(text: string, error?: boolean): void;
}
let seq = 0;
export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  push(text, error) {
    const id = ++seq;
    set((s) => ({ toasts: [...s.toasts, { id, text, error }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 3000);
  },
}));
export const useToast = () => useToasts((s) => s.push);

export function useDebounce<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

/** const { confirm, dialog } = useConfirm(); if (await confirm({...})) ...; рендерить {dialog}. */
import { createElement, type ReactNode } from 'react';
import { ConfirmDialog } from '../ui';
interface ConfirmOpts {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}
export function useConfirm(): { confirm: (o: ConfirmOpts) => Promise<boolean>; dialog: ReactNode } {
  const [st, setSt] = useState<{ o: ConfirmOpts; res: (v: boolean) => void } | null>(null);
  const close = (v: boolean) => {
    st?.res(v);
    setSt(null);
  };
  return {
    confirm: (o) => new Promise((res) => setSt({ o, res })),
    dialog: createElement(ConfirmDialog, {
      open: !!st,
      title: st?.o.title ?? '',
      message: st?.o.message ?? '',
      confirmLabel: st?.o.confirmLabel,
      danger: st?.o.danger,
      onConfirm: () => close(true),
      onCancel: () => close(false),
    }),
  };
}
