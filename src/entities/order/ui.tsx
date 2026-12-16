import type { OrderStatus } from '@/shared/types';
import { Badge } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { STATUS_COLORS } from './model';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const [color, bg] = STATUS_COLORS[status];
  return (
    <Badge color={color} background={bg}>
      {t(`status.${status}`)}
    </Badge>
  );
}
