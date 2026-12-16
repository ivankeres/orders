import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Input, Modal, Select } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { compressImage } from '@/shared/lib/image';
import { useConfirm, useToast } from '@/shared/hooks';
import { InUseError, useData } from '@/store/stores';
import type { Product } from '@/shared/types';
import { ProductThumb } from '@/entities/product/ui';
import { optionalNumber, productSchema, type ProductForm } from './schema';
import styles from './product-editor.module.css';

export interface ProductEditorProps {
  open: boolean;
  productId?: string | null;
  onClose: () => void;
  onSaved?: (p: Product) => void;
}

export function ProductEditor({ open, productId, onClose, onSaved }: ProductEditorProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={productId ? t('product.edit') : t('product.new')}
      footer={<FooterSlot productId={productId} onClose={onClose} />}
    >
      <Form key={productId ?? 'new'} productId={productId} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

/** Кнопки «дублировать / удалить / сохранить». Сохранение — submit формы по id. */
function FooterSlot({ productId, onClose }: { productId?: string | null; onClose: () => void }) {
  const { removeProduct, duplicateProduct } = useData();
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const handleDelete = async () => {
    if (
      !productId ||
      !(await confirm({
        title: t('product.delete'),
        message: t('product.deleteAsk'),
        danger: true,
        confirmLabel: t('common.delete'),
      }))
    )
      return;
    try {
      await removeProduct(productId);
      toast(t('product.deleted'));
      onClose();
    } catch (e) {
      toast(e instanceof InUseError ? t('product.inUse') : String(e), true);
    }
  };
  const handleDuplicate = async () => {
    if (productId) {
      await duplicateProduct(productId, t('product.copySuffix'));
      toast(t('product.duplicated'));
      onClose();
    }
  };
  return (
    <>
      {dialog}
      {productId && (
        <>
          <Button variant="danger" onClick={handleDelete}>
            {t('common.delete')}
          </Button>
          <Button variant="ghost" onClick={handleDuplicate}>
            {t('product.duplicate')}
          </Button>
        </>
      )}
      <Button type="submit" form="product-form">
        {t('common.save')}
      </Button>
    </>
  );
}

function Form({ productId, onClose, onSaved }: Omit<ProductEditorProps, 'open'>) {
  const { products, saveProduct } = useData();
  const toast = useToast();
  const existing = products.find((p) => p.id === productId);
  const [photos, setPhotos] = useState<string[]>(existing?.photos ?? []);
  const [url, setUrl] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: existing?.name ?? '',
      volume_value: existing?.volume_value,
      volume_unit: existing?.volume_unit ?? 'ml',
      price: existing?.price,
      cost: existing?.cost,
      stock: existing?.stock,
    },
  });
  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    try {
      const next = await Promise.all([...files].map((f) => compressImage(f)));
      setPhotos((p) => [...p, ...next]);
    } catch {
      toast(t('product.photoError'), true);
    }
  };
  const submit = handleSubmit(async (v) => {
    const saved = await saveProduct({ ...existing, ...v, photos });
    toast(t('common.saved'));
    onSaved?.(saved);
    onClose();
  });
  const numOpts = { valueAsNumber: true } as const;
  const optOpts = { setValueAs: optionalNumber } as const;
  return (
    <form id="product-form" className="stack" onSubmit={submit} noValidate>
      <Input
        label={t('product.name')}
        required
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="row">
        <div className="grow">
          <Input
            label={t('product.volume')}
            required
            type="number"
            inputMode="decimal"
            step="any"
            error={errors.volume_value?.message}
            {...register('volume_value', numOpts)}
          />
        </div>
        <div className="grow">
          <Select label={t('product.unit')} {...register('volume_unit')}>
            <option value="ml">{t('unit.ml')}</option>
            <option value="g">{t('unit.g')}</option>
            <option value="pcs">{t('unit.pcs')}</option>
          </Select>
        </div>
      </div>
      <Input
        label={t('product.price')}
        required
        type="number"
        inputMode="decimal"
        step="any"
        error={errors.price?.message}
        {...register('price', numOpts)}
      />
      <div className="row">
        <div className="grow">
          <Input
            label={t('product.cost')}
            type="number"
            inputMode="decimal"
            step="any"
            error={errors.cost?.message}
            {...register('cost', optOpts)}
          />
        </div>
        <div className="grow">
          <Input
            label={t('product.stock')}
            type="number"
            inputMode="numeric"
            error={errors.stock?.message}
            {...register('stock', optOpts)}
          />
        </div>
      </div>
      <fieldset className={styles.photos}>
        <legend>{t('product.photos')}</legend>
        <div className={styles.grid}>
          {photos.map((src, i) => (
            <div key={i} className={styles.ph}>
              <ProductThumb product={{ photos: [src], name: '' }} size={72} />
              {i === 0 ? (
                <span className="muted">{t('product.cover')}</span>
              ) : (
                <button
                  type="button"
                  className={styles.lnk}
                  onClick={() => setPhotos((p) => [src, ...p.filter((_, j) => j !== i)])}
                >
                  {t('product.makeCover')}
                </button>
              )}
              <button
                type="button"
                className={styles.lnk}
                aria-label={t('product.removePhoto')}
                onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
              >
                {t('common.delete')}
              </button>
            </div>
          ))}
        </div>
        <input
          type="file"
          accept="image/*"
          multiple
          aria-label={t('product.addPhoto')}
          data-testid="photo-input"
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="row">
          <div className="grow">
            <Input
              type="url"
              placeholder="https://"
              aria-label={t('product.photoUrl')}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <Button
            variant="ghost"
            disabled={!url.trim()}
            onClick={() => {
              setPhotos((p) => [...p, url.trim()]);
              setUrl('');
            }}
          >
            {t('product.addUrl')}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
