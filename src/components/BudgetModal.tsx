import { Target, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { getCurrency, parseAmount } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Budget } from '../types';
import { EmojiBadge } from './AccountIcon';
import { CurrencyFlag } from './CurrencyFlag';
import { Button } from './ui/Button';
import { Field } from './ui/Controls';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';
import { Select } from './ui/Select';

export function BudgetModal({
  open,
  onClose,
  budget,
}: {
  open: boolean;
  onClose: () => void;
  budget?: Budget | null;
}) {
  const { state } = useApp();
  if (!state) return null;
  return (
    <BudgetForm key={budget?.id ?? 'new'} open={open} onClose={onClose} budget={budget ?? null} />
  );
}

function BudgetForm({
  open,
  onClose,
  budget,
}: {
  open: boolean;
  onClose: () => void;
  budget: Budget | null;
}) {
  const { state, saveBudget, deleteBudget, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies;

  const expenseCats = appState.categories.filter((c) => c.type === 'expense');
  const budgetedElsewhere = new Set(
    appState.budgets.filter((b) => b.id !== budget?.id).map((b) => b.categoryId),
  );
  const availableCats = budget
    ? expenseCats.filter((c) => c.id === budget.categoryId || !budgetedElsewhere.has(c.id))
    : expenseCats.filter((c) => !budgetedElsewhere.has(c.id));

  const initialCategory = budget?.categoryId ?? availableCats[0]?.id ?? '';
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [limitStr, setLimitStr] = useState(budget ? String(budget.limit) : '');
  const [currency, setCurrency] = useState(budget?.currency ?? appState.settings.baseCurrency);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectedCat = expenseCats.find((c) => c.id === categoryId);
  const enabledCurrencies = currencies.filter((c) => c.enabled || c.code === budget?.currency);

  const submit = () => {
    setError(null);
    if (!categoryId) {
      setError('Selecciona una categoría.');
      return;
    }
    const limit = parseAmount(limitStr);
    if (!(limit > 0)) {
      setError('El límite debe ser mayor que cero.');
      return;
    }
    saveBudget({ categoryId, limit, currency }, budget?.id);
    toast(budget ? 'Presupuesto actualizado.' : 'Presupuesto creado.', 'success');
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={budget ? 'Editar presupuesto' : 'Nuevo presupuesto'}
        subtitle="Se repite todos los meses. Te avisaremos cuando te acerques al límite."
        size="md"
        footer={
          <div className="flex items-center gap-2.5">
            {budget && (
              <Button
                variant="danger-soft"
                size="icon"
                aria-label="Eliminar presupuesto"
                className="h-11 w-11"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-[18px] w-[18px]" />
              </Button>
            )}
            <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={onClose}>
              Cancelar
            </Button>
            <Button className="h-11 flex-1" onClick={submit} disabled={availableCats.length === 0}>
              {budget ? 'Guardar cambios' : 'Crear presupuesto'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {availableCats.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface-2 px-4 py-6 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Target className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-2 text-sm font-extrabold text-text">
                Todas las categorías de egreso ya tienen presupuesto
              </p>
              <p className="mt-1 text-[12.5px] font-medium text-muted">
                Edita uno existente o crea una categoría nueva en Categorías.
              </p>
            </div>
          ) : (
            <>
              <Field
                label="Categoría"
                hint={budget ? 'La categoría no se puede cambiar al editar.' : undefined}
              >
                <Select
                  aria-label="Categoría"
                  value={categoryId}
                  disabled={Boolean(budget)}
                  searchable={availableCats.length > 8}
                  onChange={setCategoryId}
                  options={availableCats.map((c) => ({
                    value: c.id,
                    label: c.name,
                    icon: <EmojiBadge emoji={c.emoji} color={c.color} size="sm" />,
                  }))}
                />
              </Field>

              {selectedCat && (
                <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface-2 px-3.5 py-3">
                  <EmojiBadge emoji={selectedCat.emoji} color={selectedCat.color} size="md" />
                  <div>
                    <div className="text-sm font-extrabold text-text">{selectedCat.name}</div>
                    <div className="text-[11.5px] font-semibold text-muted">
                      Límite mensual para esta categoría
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-[1fr_auto] gap-3">
                <Field label="Límite mensual">
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-1 transition-colors focus-within:border-primary focus-within:bg-surface">
                    <span className="text-sm font-extrabold text-muted">
                      {getCurrency(currency, currencies).symbol}
                    </span>
                    <input
                      className="w-full bg-transparent py-2.5 text-[15px] font-bold text-text outline-none placeholder:font-medium placeholder:text-faint"
                      placeholder="0,00"
                      inputMode="decimal"
                      aria-label="Límite mensual"
                      value={limitStr}
                      onChange={(e) => setLimitStr(e.target.value)}
                    />
                  </div>
                </Field>
                <Field label="Moneda">
                  <Select
                    aria-label="Moneda"
                    value={currency}
                    onChange={setCurrency}
                    options={enabledCurrencies.map((c) => ({
                      value: c.code,
                      label: c.code,
                      hint: c.name,
                      icon: <CurrencyFlag code={c.code} className="size-4" />,
                    }))}
                  />
                </Field>
              </div>

              <p className="text-xs leading-relaxed font-medium text-faint">
                Los egresos en otras monedas se convierten a {currency} usando las tasas de cambio
                actuales.
              </p>

              {error && (
                <div
                  role="alert"
                  ref={revealFormError}
                  className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-bold text-danger"
                >
                  {error}
                </div>
              )}
            </>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (budget) {
            deleteBudget(budget.id);
            toast('Presupuesto eliminado.', 'info');
          }
          setConfirmDelete(false);
          onClose();
        }}
        title="Eliminar presupuesto"
        message="Los movimientos y categorías no se borran; solo se elimina este límite mensual."
        confirmLabel="Sí, eliminar"
      />
    </>
  );
}
