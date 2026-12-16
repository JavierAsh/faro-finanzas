import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { COLOR_PALETTE, EMOJI_OPTIONS } from '../lib/constants';
import { cn, colorAlpha } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Category, CategoryType } from '../types';
import { Button } from './ui/Button';
import { ColorPicker, Field, Segmented } from './ui/Controls';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';

export function CategoryModal({
  open,
  onClose,
  category,
  defaultType,
}: {
  open: boolean;
  onClose: () => void;
  category?: Category | null;
  defaultType: CategoryType;
}) {
  const { state } = useApp();
  if (!state) return null;
  return (
    <CategoryForm
      key={category?.id ?? `new-${defaultType}`}
      open={open}
      onClose={onClose}
      category={category ?? null}
      defaultType={defaultType}
    />
  );
}

function CategoryForm({
  open,
  onClose,
  category,
  defaultType,
}: {
  open: boolean;
  onClose: () => void;
  category: Category | null;
  defaultType: CategoryType;
}) {
  const { state, saveCategory, deleteCategory, toast } = useApp();
  const appState = state!;

  const [name, setName] = useState(category?.name ?? '');
  const [type, setType] = useState<CategoryType>(category?.type ?? defaultType);
  const [emoji, setEmoji] = useState(category?.emoji ?? '📦');
  const [color, setColor] = useState(category?.color ?? COLOR_PALETTE[0]);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fallback = category
    ? (appState.categories
        .filter((c) => c.type === category.type && c.id !== category.id)
        .find((c) => c.name.toLowerCase().startsWith('otros')) ??
      appState.categories.find((c) => c.type === category.type && c.id !== category.id))
    : undefined;

  const txCount = category
    ? appState.transactions.filter((t) => t.categoryId === category.id).length
    : 0;
  const budgetCount = category
    ? appState.budgets.filter((b) => b.categoryId === category.id).length
    : 0;

  const submit = () => {
    setError(null);
    if (!name.trim()) {
      setError('Escribe un nombre para la categoría.');
      return;
    }
    const duplicate = appState.categories.some(
      (c) =>
        c.id !== category?.id &&
        c.type === type &&
        c.name.trim().toLowerCase() === name.trim().toLowerCase(),
    );
    if (duplicate) {
      setError('Ya existe una categoría con ese nombre.');
      return;
    }
    saveCategory({ name: name.trim(), type, emoji, color }, category?.id);
    toast(category ? 'Categoría actualizada.' : 'Categoría creada.', 'success');
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={category ? 'Editar categoría' : 'Nueva categoría'}
        subtitle="Personaliza cómo se ve en tus movimientos, presupuestos y reportes."
        size="lg"
        footer={
          <>
            {category && !fallback && (
              <p className="mb-3 text-[13px] font-semibold text-muted">
                Para eliminar esta categoría, primero crea otra de{' '}
                {category.type === 'income' ? 'ingresos' : 'gastos'}.
              </p>
            )}
            <div className="flex items-center gap-2.5">
              {category && (
                <Button
                  variant="danger-soft"
                  size="icon"
                  aria-label="Eliminar categoría"
                  disabled={!fallback}
                  className="h-11 w-11"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-[18px] w-[18px]" />
                </Button>
              )}
              <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={onClose}>
                Cancelar
              </Button>
              <Button className="h-11 flex-1" onClick={submit}>
                {category ? 'Guardar cambios' : 'Crear categoría'}
              </Button>
            </div>
          </>
        }
      >
        <div className="space-y-4">
          <div
            className="flex items-center gap-3.5 rounded-2xl border border-border p-3.5"
            style={{ backgroundColor: colorAlpha(color, 0.08) }}
          >
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl"
              style={{ backgroundColor: colorAlpha(color, 0.2) }}
            >
              {emoji}
            </span>
            <div className="min-w-0">
              <div className="truncate text-[15px] font-extrabold text-text">
                {name.trim() || 'Nombre de la categoría'}
              </div>
              <div className="mt-0.5 text-[12px] font-semibold text-muted">
                Categoría de {type === 'income' ? 'ingresos' : 'gastos'}
              </div>
            </div>
          </div>

          <Field label="Nombre">
            <input
              className="field"
              placeholder="Ej. Mercado, Delivery, Mascotas…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
            />
          </Field>

          <div>
            <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">Tipo</div>
            {!category && (
              <Segmented<CategoryType>
                value={type}
                onChange={setType}
                options={[
                  { value: 'expense', label: 'Gasto' },
                  { value: 'income', label: 'Ingreso' },
                ]}
              />
            )}
            {category && (
              <p className="mt-1.5 text-xs font-medium text-faint">
                {type === 'income' ? 'Ingreso' : 'Gasto'} · No se puede cambiar el tipo de una
                categoría existente.
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">Icono</div>
            <div className="grid max-h-[148px] grid-cols-8 gap-1.5 overflow-y-auto rounded-2xl border border-border bg-surface-2 p-2 sm:grid-cols-10">
              {EMOJI_OPTIONS.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-label={`Emoji ${e}`}
                  aria-pressed={emoji === e}
                  onClick={() => setEmoji(e)}
                  className={cn(
                    'focus-ring flex h-9 cursor-pointer items-center justify-center rounded-xl text-lg transition-all hover:bg-surface-3',
                    emoji === e && 'bg-surface shadow-[0_0_0_2px_var(--primary)]',
                  )}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">Color</div>
            <ColorPicker colors={COLOR_PALETTE} value={color} onChange={setColor} />
          </div>

          {error && (
            <div
              role="alert"
              ref={revealFormError}
              className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-bold text-danger"
            >
              {error}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (category) {
            const fallbackName = fallback?.name ?? 'otra categoría';
            const ok = deleteCategory(category.id);
            if (ok) {
              toast(
                txCount + budgetCount > 0
                  ? `Categoría eliminada. Sus movimientos y presupuestos se movieron a "${fallbackName}".`
                  : 'Categoría eliminada.',
                'info',
              );
              onClose();
            }
          }
          setConfirmDelete(false);
        }}
        title="Eliminar categoría"
        message={
          txCount + budgetCount > 0
            ? `Esta categoría tiene ${txCount} movimiento${txCount === 1 ? '' : 's'} y ${budgetCount} presupuesto${budgetCount === 1 ? '' : 's'}. Se moverán a "${fallback?.name ?? 'otra categoría'}" (si ya existe un presupuesto para esa categoría, se conserva el existente).`
            : 'La categoría se eliminará de tus listas. Esta acción no se puede deshacer.'
        }
        confirmLabel="Sí, eliminar"
      />
    </>
  );
}
