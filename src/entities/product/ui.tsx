import type { Product } from '@/shared/types';
import styles from './product.module.css';

export function ProductThumb({
  product,
  size = 44,
}: {
  product?: Pick<Product, 'photos' | 'name'>;
  size?: number;
}) {
  const src = product?.photos[0];
  return src ? (
    <img
      className={styles.thumb}
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  ) : (
    <span className={styles.ph} aria-hidden="true" style={{ width: size, height: size }}>
      {(product?.name ?? '?').slice(0, 1).toUpperCase()}
    </span>
  );
}
