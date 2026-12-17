import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Landmark,
  Mic,
  MicOff,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { formatDateShort } from '../lib/finance';
import { cn, formatMoney } from '../lib/utils';
import { parseVoiceTransaction, VOICE_EXAMPLE_PHRASES } from '../lib/voice';
import { type TransactionInput, useApp } from '../store/AppProvider';
import { AccountIcon, CategoryIcon } from './AccountIcon';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

interface VoiceTransactionModalProps {
  open: boolean;
  onClose: () => void;
  onEditDraft: (draft: Partial<TransactionInput>) => void;
}

export function VoiceTransactionModal({ open, onClose, onEditDraft }: VoiceTransactionModalProps) {
  const { state } = useApp();
  if (!open || !state) return null;
  return <VoiceTransactionContent onClose={onClose} onEditDraft={onEditDraft} />;
}

function VoiceTransactionContent({
  onClose,
  onEditDraft,
}: {
  onClose: () => void;
  onEditDraft: (draft: Partial<TransactionInput>) => void;
}) {
  const { state, saveTransaction, toast } = useApp();
  const navigate = useNavigate();
  const [validationError, setValidationError] = useState<string | null>(null);

  const appState = state!;
  const activeAccounts = appState.accounts.filter((a) => !a.archived);
  const currencies = appState.settings.currencies;

  const {
    supported,
    listening,
    transcript,
    interimTranscript,
    error: speechError,
    setTranscript,
    start,
    stop,
    reset,
  } = useSpeechDictation({ lang: 'es-VE' });

  const effectiveText = (interimTranscript || transcript).trim();

  const parsed = useMemo(() => {
    if (!effectiveText) return null;
    return parseVoiceTransaction(effectiveText, {
      accounts: appState.accounts,
      categories: appState.categories,
      currencies,
    });
  }, [effectiveText, appState.accounts, appState.categories, currencies]);

  const fromAccount = activeAccounts.find((a) => a.id === parsed?.accountId);
  const toAccount = activeAccounts.find((a) => a.id === parsed?.toAccountId);
  const category = appState.categories.find((c) => c.id === parsed?.categoryId);

  const buildDraft = (): Partial<TransactionInput> | null => {
    if (!parsed || !fromAccount) return null;
    return {
      type: parsed.type,
      amount: parsed.amount,
      currency: fromAccount.currency,
      accountId: fromAccount.id,
      toAccountId: parsed.type === 'transfer' ? toAccount?.id : undefined,
      toAmount: parsed.type === 'transfer' ? parsed.toAmount : undefined,
      toCurrency: parsed.type === 'transfer' ? toAccount?.currency : undefined,
      categoryId: parsed.type === 'transfer' ? undefined : category?.id,
      date: parsed.date,
      note: parsed.note,
    };
  };

  const canSaveDirect = Boolean(
    parsed &&
      fromAccount &&
      parsed.amount > 0 &&
      (parsed.type !== 'transfer' ||
        (toAccount && toAccount.id !== fromAccount.id && (parsed.toAmount ?? 0) > 0)),
  );

  const handleSaveDirect = () => {
    setValidationError(null);
    const draft = buildDraft();
    if (!draft || !parsed || !fromAccount || !(parsed.amount > 0)) {
      setValidationError('Indica un monto mayor que cero para guardar el movimiento.');
      return;
    }
    if (parsed.type === 'transfer') {
      if (
        !toAccount ||
        toAccount.id === fromAccount.id ||
        !(parsed.toAmount && parsed.toAmount > 0)
      ) {
        setValidationError('Necesitas dos cuentas distintas para guardar una transferencia.');
        return;
      }
      saveTransaction({
        type: 'transfer',
        amount: parsed.amount,
        currency: fromAccount.currency,
        accountId: fromAccount.id,
        toAccountId: toAccount.id,
        toAmount: parsed.toAmount,
        toCurrency: toAccount.currency,
        date: parsed.date,
        note: parsed.note,
      });
    } else {
      saveTransaction({
        type: parsed.type,
        amount: parsed.amount,
        currency: fromAccount.currency,
        accountId: fromAccount.id,
        categoryId: category?.id,
        date: parsed.date,
        note: parsed.note,
      });
    }
    toast('Movimiento dictado y registrado.', 'success');
    reset();
    onClose();
  };

  const handleEdit = () => {
    const draft = buildDraft();
    stop();
    onClose();
    onEditDraft(draft ?? {});
  };

  const typeMeta =
    parsed?.type === 'income'
      ? { label: 'Ingreso', icon: ArrowDownLeft, cls: 'bg-positive-soft text-positive' }
      : parsed?.type === 'transfer'
        ? { label: 'Transferencia', icon: ArrowLeftRight, cls: 'bg-info-soft text-info' }
        : { label: 'Egreso', icon: ArrowUpRight, cls: 'bg-danger-soft text-danger' };

  return (
    <Modal
      open
      onClose={() => {
        stop();
        onClose();
      }}
      title="Dictar movimiento por voz"
      subtitle="Habla de forma natural en español o escribe una frase rápida."
      size="md"
      footer={
        activeAccounts.length === 0 ? (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              onClose();
              navigate('/accounts');
            }}
          >
            Ir a Cuentas
          </Button>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              className="h-11 flex-1 sm:flex-none"
              onClick={() => {
                stop();
                onClose();
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="secondary"
              className="h-11 flex-1"
              onClick={handleEdit}
              disabled={!parsed}
            >
              <Pencil className="size-4" aria-hidden="true" />
              Editar detalles
            </Button>
            <Button className="h-11 flex-1" onClick={handleSaveDirect} disabled={!canSaveDirect}>
              Guardar movimiento
            </Button>
          </div>
        )
      }
    >
      {activeAccounts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface-2 px-4 py-8 text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Landmark className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-2 text-base font-extrabold text-text">Aún no tienes cuentas</h3>
          <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-muted">
            Crea al menos una cuenta antes de dictar gastos o ingresos.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-2xl border border-border bg-surface-2 px-4 py-5 text-center">
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                if (listening) stop();
                else start();
              }}
              aria-label={listening ? 'Detener dictado por voz' : 'Comenzar dictado por voz'}
              className={cn(
                'focus-ring relative flex size-16 cursor-pointer items-center justify-center rounded-full transition-all',
                listening
                  ? 'bg-danger text-white shadow-[0_0_0_8px_color-mix(in_srgb,var(--danger)_18%,transparent)]'
                  : 'bg-primary text-primary-fg shadow-[0_10px_24px_-10px_var(--primary)] hover:bg-primary-hover',
              )}
            >
              {listening ? (
                <MicOff className="size-7" aria-hidden="true" />
              ) : (
                <Mic className="size-7" aria-hidden="true" />
              )}
            </button>
            <p className="mt-3 text-sm font-extrabold text-text">
              {listening
                ? 'Escuchando… habla ahora'
                : supported
                  ? 'Toca el micrófono y di tu movimiento'
                  : 'Dictado directo no disponible en este navegador'}
            </p>
            <p className="mt-0.5 text-xs font-medium text-muted">
              {supported
                ? 'También puedes editar o escribir la frase abajo.'
                : 'Escribe la frase o usa el micrófono del teclado de tu teléfono.'}
            </p>
          </div>

          <div>
            <label
              htmlFor="voice-transcript-input"
              className="mb-1.5 block text-xs font-bold text-muted"
            >
              Frase detectada
            </label>
            <textarea
              id="voice-transcript-input"
              rows={2}
              className="field resize-none text-sm"
              placeholder="Ej. Gasté 15 dólares en almuerzo con Banesco"
              value={interimTranscript ? `${transcript} ${interimTranscript}`.trim() : transcript}
              onChange={(e) => {
                setValidationError(null);
                setTranscript(e.target.value);
              }}
            />
          </div>

          {!effectiveText && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-muted">
                <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                <span>Prueba con un ejemplo</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {VOICE_EXAMPLE_PHRASES.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => {
                      setValidationError(null);
                      setTranscript(phrase);
                    }}
                    className="focus-ring cursor-pointer rounded-xl border border-border bg-surface-2 px-2.5 py-1.5 text-left text-xs font-semibold text-text transition-colors hover:border-primary/40 hover:bg-primary-soft/50"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>
          )}

          {speechError && (
            <div
              role="status"
              className="rounded-xl border border-amber/25 bg-amber-soft px-3.5 py-2.5 text-xs font-bold text-amber"
            >
              {speechError}
            </div>
          )}

          {parsed && (
            <div className="rounded-2xl border border-primary/20 bg-surface-2/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold',
                    typeMeta.cls,
                  )}
                >
                  <typeMeta.icon className="size-3.5" aria-hidden="true" />
                  {typeMeta.label}
                </span>
                <span className="text-xs font-semibold text-muted">
                  {formatDateShort(parsed.date)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-2xl font-black tracking-tight text-text tabular-nums">
                  {parsed.amount > 0 && fromAccount
                    ? formatMoney(parsed.amount, fromAccount.currency, currencies)
                    : 'Monto pendiente'}
                </div>
                {parsed.convertedFromSpoken && parsed.spokenCurrency && fromAccount && (
                  <span className="rounded-lg bg-info-soft px-2 py-1 text-[11px] font-bold text-info">
                    Convertido desde{' '}
                    {formatMoney(parsed.rawAmount, parsed.spokenCurrency, currencies)}
                  </span>
                )}
              </div>

              <div className="mt-3 grid gap-2 text-xs font-semibold text-muted sm:grid-cols-2">
                {fromAccount && (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
                    <AccountIcon
                      icon={fromAccount.icon}
                      bankId={fromAccount.bankId}
                      color={fromAccount.color}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-[10.5px] text-faint">
                        {parsed.type === 'transfer' ? 'Desde' : 'Cuenta'}
                      </div>
                      <div className="truncate font-bold text-text">{fromAccount.name}</div>
                    </div>
                  </div>
                )}

                {parsed.type === 'transfer' && toAccount ? (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
                    <AccountIcon
                      icon={toAccount.icon}
                      bankId={toAccount.bankId}
                      color={toAccount.color}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-[10.5px] text-faint">Hacia</div>
                      <div className="truncate font-bold text-text">
                        {toAccount.name}
                        {parsed.toAmount
                          ? ` (${formatMoney(parsed.toAmount, toAccount.currency, currencies)})`
                          : ''}
                      </div>
                    </div>
                  </div>
                ) : (
                  category && (
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
                      <span
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${category.color}20`, color: category.color }}
                      >
                        <CategoryIcon icon={category.emoji} className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10.5px] text-faint">Categoría</div>
                        <div className="truncate font-bold text-text">{category.name}</div>
                      </div>
                    </div>
                  )
                )}
              </div>

              {parsed.note && (
                <div className="mt-2.5 text-xs font-semibold text-muted">
                  Nota: <span className="font-bold text-text">{parsed.note}</span>
                </div>
              )}
            </div>
          )}

          {validationError && (
            <div
              role="alert"
              className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-xs font-bold text-danger"
            >
              {validationError}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
