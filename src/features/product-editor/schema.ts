import { z } from 'zod';
import { t } from '@/shared/i18n';

const opt = (v: unknown) => (v === '' || v == null || Number.isNaN(v) ? undefined : Number(v));
export const productSchema = z.object({
  name: z.string().trim().min(1, t('err.required')),
  volume_value: z.number({ error: t('err.number') }).positive(t('err.positive')),
  volume_unit: z.enum(['ml', 'g', 'pcs']),
  price: z.number({ error: t('err.number') }).positive(t('err.positive')),
  cost: z
    .number({ error: t('err.number') })
    .min(0, t('err.nonNegative'))
    .optional(),
  stock: z
    .number({ error: t('err.number') })
    .min(0, t('err.nonNegative'))
    .optional(),
});
export type ProductForm = z.infer<typeof productSchema>;
export const optionalNumber = opt;
