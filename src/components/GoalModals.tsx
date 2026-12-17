import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { COLOR_PALETTE } from '../lib/constants';
import { goalSaved, todayISO } from '../lib/finance';
import { colorAlpha, formatMoney, getCurrency, parseAmount } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Goal } from '../types';
import { EmojiBadge } from './AccountIcon';
import { CurrencyFlag } from './CurrencyFlag';
import { IconPicker } from './IconPicker';
import { Button } from './ui/Button';
import { ColorPicker, Field } from './ui/Controls';
import { DatePicker } from './ui/DatePicker';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';
import { Select } from './ui/Select';

/* ------------------------------- Crear / editar meta ------------------------------- */

export function GoalModal({
  open,
  onClose,
  goal,
}: {
  open: boolean;
  onClose: () => void;
  goal?: Goal | null;
}) {
  const { state } = useApp();
  if (!state) return null;
  return <GoalForm key={goal?.id ?? 'new'} open={open} onClose={onClose} goal={goal ?? null} />;
}

function GoalForm({
  open,
  onClose,
  goal,
}: {
  open: boolean;
  onClose: () => void;
  goal: Goal | null;
}) {
  const { state, saveGoal, deleteGoal, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies;
  const enabled = currencies.filter((c) => c.enabled || c.code === goal?.currency);

  const [name, setName] = useState(goal?.name ?? '');
  const [targetStr, setTargetStr] = useState(goal ? String(goal.target) : '');
  const [currency, setCurrency] = useState(goal?.currency ?? appState.settings.baseCurrency);
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  const [emoji, setEmoji] = useState(goal?.emoji ?? 'target');
  const [color, setColor] = useState(goal?.color ?? COLOR_PALETTE[0]);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const target = parseAmount(targetStr);
  const symbol = getCurrency(currency, currencies).symbol;

  const submit = () => {
    setError(null);
    if (!name.trim()) {
      setError('Escribe un nombre para la meta.');
      return;
    }
    if (!(target > 0)) {
      setError('La meta debe ser mayor que cero.');
      return;
    }
    saveGoal(
      {
        name: name.trim(),
        target,
        currency,
        deadline: deadline || undefined,
        emoji,
        color,
      },
      goal?.id,
    );
    toast(goal ? 'Meta actualizada.' : 'Meta creada.', 'success');
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={goal ? 'Editar meta' : 'Nueva meta de ahorro'}
        subtitle="Ponle nombre, monto y fecha a eso que quieres lograr."
        size="lg"
        footer={
          <div className="flex items-center gap-2.5">
            {goal && (
              <Button
                variant="danger-soft"
                size="icon"
                aria-label="Eliminar meta"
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
              {goal ? 'Guardar cambios' : 'Crear meta'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div
            className="flex items-center gap-3.5 rounded-2xl border border-border p-3.5"
            style={{ backgroundColor: colorAlpha(color, 0.08) }}
          >
            <EmojiBadge emoji={emoji} color={color} size="lg" className="h-14 w-14" />
            <div className="min-w-0">
              <div className="truncate text-[15px] font-extrabold text-text">
                {name.trim() || 'Nombre de tu meta'}
              </div>
              <div className="mt-1 text-[12.5px] font-semibold text-muted">
                Meta: {formatMoney(target > 0 ? target : 0, currency, currencies)}
                {deadline ? ` · para ${deadline.split('-').reverse().join('/')}` : ''}
              </div>
            </div>
          </div>

          <Field label="Nombre de la meta">
            <input
              className="field"
              placeholder="Ej. Fondo de emergencia, Viaje, Laptop…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
            />
          </Field>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field label="Monto objetivo">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-1 transition-colors focus-within:border-primary focus-within:bg-surface">
                <span className="text-sm font-extrabold text-muted">{symbol}</span>
                <input
                  className="w-full bg-transparent py-2.5 text-[15px] font-bold text-text outline-none placeholder:font-medium placeholder:text-faint"
                  placeholder="0,00"
                  inputMode="decimal"
                  aria-label="Monto objetivo"
                  value={targetStr}
                  onChange={(e) => setTargetStr(e.target.value)}
                />
              </div>
            </Field>
            <Field label="Moneda">
              <Select
                aria-label="Moneda"
                value={currency}
                onChange={setCurrency}
                options={enabled.map((c) => ({
                  value: c.code,
                  label: c.code,
                  hint: c.name,
                  icon: <CurrencyFlag code={c.code} className="size-4" />,
                }))}
              />
            </Field>
          </div>

          <Field label="Fecha límite (opcional)">
            <DatePicker
              aria-label="Fecha límite"
              value={deadline}
              onChange={setDeadline}
              allowClear
              placeholder="Sin fecha límite"
            />
          </Field>

          <div>
            <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">Icono</div>
            <IconPicker value={emoji} onChange={setEmoji} />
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
          if (goal) {
            deleteGoal(goal.id);
            toast('Meta eliminada.', 'info');
          }
          setConfirmDelete(false);
          onClose();
        }}
        title="Eliminar meta"
        message="Se eliminará la meta y su historial de abonos. Los movimientos de tus cuentas no se tocan."
        confirmLabel="Sí, eliminar"
      />
    </>
  );
}

/* ------------------------------- Abonar / retirar ------------------------------- */

export function GoalContributionModal({
  open,
  onClose,
  goal,
  mode,
}: {
  open: boolean;
  onClose: () => void;
  goal: Goal | null;
  mode: 'add' | 'withdraw';
}) {
  const { state } = useApp();
  if (!state || !goal) return null;
  return (
    <ContributionForm
      key={`${goal.id}-${mode}-${open ? 'open' : 'closed'}`}
      open={open}
      onClose={onClose}
      goal={goal}
      mode={mode}
    />
  );
}

function ContributionForm({
  open,
  onClose,
  goal,
  mode,
}: {
  open: boolean;
  onClose: () => void;
  goal: Goal;
  mode: 'add' | 'withdraw';
}) {
  const { state, addGoalContribution, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies;
  const saved = goalSaved(goal);
  const currency = goal.currency;
  const symbol = getCurrency(currency, currencies).symbol;

  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const amount = parseAmount(amountStr);

  const submit = () => {
    setError(null);
    if (!(amount > 0)) {
      setError('Escribe un monto mayor que cero.');
      return;
    }
    if (mode === 'withdraw' && amount > saved + 0.005) {
      setError(`Solo tienes ${formatMoney(saved, currency, currencies)} ahorrados en esta meta.`);
      return;
    }
    if (!date) {
      setError('Selecciona una fecha.');
      return;
    }
    const ok = addGoalContribution(goal.id, {
      amount: mode === 'add' ? amount : -amount,
      date,
      note,
    });
    if (ok) {
      toast(
        mode === 'add'
          ? `Abono registrado en "${goal.name}".`
          : `Retiro registrado de "${goal.name}".`,
        'success',
      );
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'add' ? `Abonar a ${goal.name}` : `Retirar de ${goal.name}`}
      subtitle={`Ahorrado actualmente: ${formatMoney(saved, currency, currencies)} de ${formatMoney(goal.target, currency, currencies)}`}
      size="sm"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="h-11 flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button className="h-11 flex-1" onClick={submit}>
            {mode === 'add' ? 'Registrar abono' : 'Registrar retiro'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label={mode === 'add' ? 'Monto a abonar' : 'Monto a retirar'}>
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface-2 px-4 py-2 transition-colors focus-within:border-primary focus-within:bg-surface">
            <span className="text-2xl font-extrabold text-muted">{symbol}</span>
            <input
              className="w-full bg-transparent py-1.5 text-[28px] font-extrabold tracking-tight text-text outline-none placeholder:text-faint"
              placeholder="0,00"
              inputMode="decimal"
              aria-label={mode === 'add' ? 'Monto a abonar' : 'Monto a retirar'}
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
            />
            <span className="text-xs font-bold text-faint">{currency}</span>
          </div>
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Fecha">
            <DatePicker aria-label="Fecha" value={date} onChange={setDate} />
          </Field>
          <Field label="Nota (opcional)">
            <input
              className="field"
              placeholder="Ej. Quincena"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={90}
            />
          </Field>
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
  );
}
