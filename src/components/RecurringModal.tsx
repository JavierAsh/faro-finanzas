import { parseISO } from 'date-fns';
import { Landmark, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FREQUENCIES } from '../lib/constants';
import { todayISO } from '../lib/finance';
import { getCurrency, parseAmount } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Frequency, Recurring } from '../types';
import { AccountIcon, EmojiBadge } from './AccountIcon';
import { normalizeDomain, RecurringLogo } from './RecurringLogo';
import { Button } from './ui/Button';
import { Field, Segmented, Toggle } from './ui/Controls';
import { DatePicker } from './ui/DatePicker';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';
import { Select } from './ui/Select';

export function RecurringModal({
  open,
  onClose,
  recurring,
}: {
  open: boolean;
  onClose: () => void;
  recurring?: Recurring | null;
}) {
  const { state } = useApp();
  if (!state) return null;
  return (
    <RecurringForm
      key={recurring?.id ?? 'new'}
      open={open}
      onClose={onClose}
      recurring={recurring ?? null}
    />
  );
}

function RecurringForm({
  open,
  onClose,
  recurring,
}: {
  open: boolean;
  onClose: () => void;
  recurring: Recurring | null;
}) {
  const { state, saveRecurring, deleteRecurring, toast } = useApp();
  const navigate = useNavigate();
  const appState = state!;
  const currencies = appState.settings.currencies;

  const activeAccounts = appState.accounts.filter((a) => !a.archived);
  const accounts = recurring
    ? appState.accounts.filter((a) => !a.archived || a.id === recurring.accountId)
    : activeAccounts;

  const initType: 'income' | 'expense' = recurring?.type ?? 'expense';
  const catsFor = (t: 'income' | 'expense') => appState.categories.filter((c) => c.type === t);
  const initAccountId = recurring?.accountId ?? activeAccounts[0]?.id ?? '';
  const initCats = catsFor(initType);

  const [name, setName] = useState(recurring?.name ?? '');
  const [type, setType] = useState<'income' | 'expense'>(initType);
  const [amountStr, setAmountStr] = useState(recurring ? String(recurring.amount) : '');
  const [accountId, setAccountId] = useState(initAccountId);
  const [categoryId, setCategoryId] = useState(recurring?.categoryId ?? initCats[0]?.id ?? '');
  const [frequency, setFrequency] = useState<Frequency>(recurring?.frequency ?? 'monthly');
  const [nextDate, setNextDate] = useState(recurring?.nextDate ?? todayISO());
  const [domain, setDomain] = useState(recurring?.domain ?? '');
  const [autoPost, setAutoPost] = useState(recurring?.autoPost ?? true);
  const [active, setActive] = useState(recurring?.active ?? true);
  const [note, setNote] = useState(recurring?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const account = accounts.find((a) => a.id === accountId);
  const categories = catsFor(type);
  const symbol = account ? getCurrency(account.currency, currencies).symbol : '$';
  const amount = parseAmount(amountStr);
  const noAccounts = accounts.length === 0;

  const handleTypeChange = (next: 'income' | 'expense') => {
    setType(next);
    const cats = catsFor(next);
    if (!cats.some((c) => c.id === categoryId)) setCategoryId(cats[0]?.id ?? '');
    setError(null);
  };

  const submit = () => {
    setError(null);
    if (!name.trim()) {
      setError('Escribe un nombre para el recurrente.');
      return;
    }
    if (!account) {
      setError('Selecciona una cuenta.');
      return;
    }
    if (!(amount > 0)) {
      setError('El monto debe ser mayor que cero.');
      return;
    }
    if (!categoryId) {
      setError('Selecciona una categoría.');
      return;
    }
    if (!nextDate) {
      setError('Selecciona la próxima fecha.');
      return;
    }
    const d = parseISO(nextDate);
    const anchorDay = Number.isNaN(d.getTime()) ? new Date().getDate() : d.getDate();
    const selectedCategory = categories.find((c) => c.id === categoryId);
    const normalizedDomain = normalizeDomain(domain) ?? undefined;
    saveRecurring(
      {
        name: name.trim(),
        type,
        accountId: account.id,
        categoryId,
        amount,
        currency: account.currency,
        frequency,
        nextDate,
        anchorDay,
        domain: normalizedDomain,
        autoPost,
        active,
        note,
      },
      recurring?.id,
    );
    void selectedCategory;
    toast(recurring ? 'Recurrente actualizado.' : 'Recurrente creado.', 'success');
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={recurring ? 'Editar recurrente' : 'Nuevo movimiento recurrente'}
        subtitle="Aquellos pagos o ingresos que se repiten cada cierto tiempo."
        size="lg"
        footer={
          noAccounts ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                onClose();
                navigate('/accounts?new=1');
              }}
            >
              Ir a Cuentas
            </Button>
          ) : (
            <div className="flex items-center gap-2.5">
              {recurring && (
                <Button
                  variant="danger-soft"
                  size="icon"
                  aria-label="Eliminar recurrente"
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
                {recurring ? 'Guardar cambios' : 'Crear recurrente'}
              </Button>
            </div>
          )
        }
      >
        {noAccounts ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface-2 px-4 py-8 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Landmark className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-2 text-base font-extrabold text-text">
              Primero necesitas una cuenta
            </h3>
            <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-muted">
              Los movimientos recurrentes se registran en una cuenta. Crea una para continuar.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <Segmented<'income' | 'expense'>
              value={type}
              onChange={handleTypeChange}
              options={[
                { value: 'expense', label: 'Egreso recurrente' },
                { value: 'income', label: 'Ingreso recurrente' },
              ]}
            />

            <Field label="Nombre">
              <input
                className="field"
                placeholder="Ej. Alquiler, Sueldo, Internet, Streaming…"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Monto">
                <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-1 transition-colors focus-within:border-primary focus-within:bg-surface">
                  <span className="text-sm font-extrabold text-muted">{symbol}</span>
                  <input
                    className="w-full bg-transparent py-2.5 text-[15px] font-bold text-text outline-none placeholder:font-medium placeholder:text-faint"
                    placeholder="0,00"
                    inputMode="decimal"
                    aria-label="Monto"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                  />
                  <span className="text-xs font-bold text-faint">{account?.currency}</span>
                </div>
              </Field>
              <Field label="Cuenta">
                <Select
                  aria-label="Cuenta"
                  value={accountId}
                  onChange={setAccountId}
                  options={accounts.map((a) => ({
                    value: a.id,
                    label: `${a.name}${a.archived ? ' (archivada)' : ''}`,
                    hint: a.currency,
                    icon: <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="sm" />,
                  }))}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Categoría">
                <Select
                  aria-label="Categoría"
                  value={categoryId}
                  onChange={setCategoryId}
                  searchable={categories.length > 8}
                  options={categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                    icon: <EmojiBadge emoji={c.emoji} color={c.color} size="sm" />,
                  }))}
                />
              </Field>
              <Field label="Frecuencia">
                <Select
                  aria-label="Frecuencia"
                  value={frequency}
                  onChange={(v) => setFrequency(v as Frequency)}
                  options={FREQUENCIES.map((f) => ({
                    value: f.value,
                    label: f.label,
                  }))}
                />
              </Field>
            </div>

            <Field
              label="Dominio del servicio (logo opcional)"
              hint="Ej. netflix.com, spotify.com, cantv.com.ve, digitel.com.ve. Mostraremos su logo."
            >
              <div className="flex items-center gap-2.5">
                <RecurringLogo
                  domain={domain}
                  fallbackEmoji={
                    categories.find((c) => c.id === categoryId)?.emoji ??
                    (type === 'income' ? 'banknote' : 'repeat')
                  }
                  fallbackColor={
                    categories.find((c) => c.id === categoryId)?.color ?? 'var(--primary-soft)'
                  }
                  size="md"
                />
                <input
                  className="field min-w-0 flex-1"
                  placeholder="netflix.com"
                  aria-label="Dominio del servicio"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  maxLength={100}
                />
              </div>
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                label="Próxima fecha"
                hint={
                  frequency === 'monthly' || frequency === 'yearly'
                    ? 'Se repetirá el mismo día de cada mes/año (ajustado si el mes es más corto).'
                    : undefined
                }
              >
                <DatePicker aria-label="Próxima fecha" value={nextDate} onChange={setNextDate} />
              </Field>
              <Field label="Nota (opcional)">
                <input
                  className="field"
                  placeholder="Ej. Se debita de Banesco"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={100}
                />
              </Field>
            </div>

            <div className="space-y-3 rounded-2xl border border-border bg-surface-2 px-4 py-3.5">
              <Toggle
                checked={autoPost}
                onChange={setAutoPost}
                label="Registrar automáticamente"
                description="Al abrir Marea en la fecha indicada, el movimiento se añade solo. Si lo desactivas, aparecerá como recordatorio para que lo registres tú."
              />
              <div className="border-t border-border pt-3">
                <Toggle
                  checked={active}
                  onChange={setActive}
                  label="Recurrente activo"
                  description="Puedes pausarlo sin borrar la configuración."
                />
              </div>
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
        )}
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (recurring) {
            deleteRecurring(recurring.id);
            toast('Recurrente eliminado.', 'info');
          }
          setConfirmDelete(false);
          onClose();
        }}
        title="Eliminar recurrente"
        message="No se volverá a registrar automáticamente. Los movimientos que ya generó se mantienen en tu historial."
        confirmLabel="Sí, eliminar"
      />
    </>
  );
}
