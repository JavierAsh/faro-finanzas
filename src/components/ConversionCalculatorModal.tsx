import { ArrowLeftRight, Check, Copy, Share2, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  cn,
  convert,
  formatMoney,
  formatRate,
  getCurrency,
  parseAmount,
  roundTo,
} from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { PaymentProfile } from '../types';
import { CurrencyFlag } from './CurrencyFlag';
import { Money } from './Money';
import { Button } from './ui/Button';
import { Toggle } from './ui/Controls';
import { Modal } from './ui/Modal';
import { Select } from './ui/Select';

function formatPaymentProfileLines(profile: PaymentProfile): string {
  const lines: string[] = [profile.label];
  if (profile.bank) lines.push(`Banco / plataforma: ${profile.bank}`);
  if (profile.documentId) lines.push(`Cédula / RIF: ${profile.documentId}`);
  if (profile.phone) lines.push(`Teléfono: ${profile.phone}`);
  if (profile.accountNumber) lines.push(`Cuenta / usuario: ${profile.accountNumber}`);
  if (profile.extraNote) lines.push(`Nota: ${profile.extraNote}`);
  return lines.join('\n');
}

export function ConversionCalculatorModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { state, toast } = useApp();
  const appState = state!;
  const allCurrencies = appState.settings.currencies;
  const enabledCurrencies = allCurrencies.filter((c) => c.enabled);
  const intlCurrencies = useMemo(
    () => enabledCurrencies.filter((c) => c.code !== 'VES'),
    [enabledCurrencies],
  );
  const vesCurrency =
    enabledCurrencies.find((c) => c.code === 'VES') ?? allCurrencies.find((c) => c.code === 'VES');
  const hidden = appState.settings.hideBalances;
  const paymentProfiles = appState.settings.paymentProfiles ?? [];

  const defaultIntl = intlCurrencies.some((c) => c.code === 'USD')
    ? 'USD'
    : (intlCurrencies[0]?.code ?? 'USD');

  const [amountStr, setAmountStr] = useState('1');
  const [intlCode, setIntlCode] = useState(defaultIntl);
  const [direction, setDirection] = useState<'to_ves' | 'from_ves'>('to_ves');
  const [includePayment, setIncludePayment] = useState(paymentProfiles.length > 0);
  const [selectedProfileId, setSelectedProfileId] = useState(paymentProfiles[0]?.id ?? '');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    if (paymentProfiles.length > 0 && !paymentProfiles.some((p) => p.id === selectedProfileId)) {
      setSelectedProfileId(paymentProfiles[0].id);
    }
  }, [open, paymentProfiles, selectedProfileId]);

  const safeIntl = intlCurrencies.some((c) => c.code === intlCode) ? intlCode : defaultIntl;
  const vesCode = vesCurrency?.code ?? 'VES';
  const safeFrom = direction === 'to_ves' ? safeIntl : vesCode;
  const safeTo = direction === 'to_ves' ? vesCode : safeIntl;

  const amount = parseAmount(amountStr);
  const converted = useMemo(() => {
    if (!(amount > 0) || !vesCurrency) return 0;
    return roundTo(convert(amount, safeFrom, safeTo, allCurrencies), 2);
  }, [amount, safeFrom, safeTo, allCurrencies, vesCurrency]);

  const intlToVesRate = vesCurrency ? convert(1, safeIntl, vesCode, allCurrencies) : 1;
  const selectedProfile =
    paymentProfiles.find((p) => p.id === selectedProfileId) ?? paymentProfiles[0];

  const shareText = useMemo(() => {
    const sourceText = formatMoney(amount > 0 ? amount : 0, safeFrom, allCurrencies);
    const targetText = formatMoney(converted, safeTo, allCurrencies);
    const lines = [
      `Monto: ${targetText}`,
      `Equivalente a ${sourceText} (1 ${safeIntl} = ${formatRate(intlToVesRate)} Bs.)`,
    ];
    if (includePayment && selectedProfile) {
      lines.push('', 'Datos de pago:', formatPaymentProfileLines(selectedProfile));
    }
    return lines.join('\n');
  }, [
    amount,
    converted,
    safeFrom,
    safeTo,
    safeIntl,
    intlToVesRate,
    allCurrencies,
    includePayment,
    selectedProfile,
  ]);

  const toggleDirection = () => {
    setDirection((d) => (d === 'to_ves' ? 'from_ves' : 'to_ves'));
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      toast(
        includePayment && selectedProfile
          ? 'Monto y datos de pago copiados.'
          : 'Conversión copiada.',
        'success',
      );
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast('No se pudo copiar al portapapeles.', 'error');
    }
  };

  const shareMessage = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Datos de pago · Marea',
          text: shareText,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await copyMessage();
  };

  const fromSymbol = getCurrency(safeFrom, allCurrencies).symbol;
  const canConvert = Boolean(vesCurrency && intlCurrencies.length > 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Calculadora de conversión"
      subtitle="Convierte entre monedas internacionales y bolívares (nunca entre divisas)."
      size="md"
    >
      {!canConvert ? (
        <div className="space-y-3 py-2 text-center">
          <p className="text-sm font-medium text-muted">
            Activa al menos una moneda internacional (USD, EUR o USDT) y Bolívares en Ajustes para
            usar la calculadora.
          </p>
          <Link
            to="/settings#tasas"
            onClick={onClose}
            className="focus-ring inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-fg"
          >
            Ir a Monedas y tasas
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Selector de moneda internacional (solo Intl <-> VES) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-muted">Moneda internacional ↔ Bs.</span>
              <span className="text-[11px] font-semibold text-faint">
                Tasa: 1 {safeIntl} = {hidden ? 'Bs. ••••••' : `${formatRate(intlToVesRate)} Bs.`}
              </span>
            </div>
            {intlCurrencies.length <= 5 ? (
              <fieldset
                className="m-0 flex flex-wrap gap-1.5 border-0 p-0"
                aria-label="Moneda internacional para convertir a bolívares"
              >
                {intlCurrencies.map((c) => {
                  const active = c.code === safeIntl;
                  const unitBs = convert(1, c.code, vesCode, allCurrencies);
                  return (
                    <button
                      key={c.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setIntlCode(c.code)}
                      className={cn(
                        'focus-ring inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition-colors',
                        active
                          ? 'border-primary bg-primary-soft text-primary'
                          : 'border-border bg-surface-2 text-text hover:border-border-strong',
                      )}
                    >
                      <CurrencyFlag code={c.code} className="size-4 shrink-0" />
                      <span>{c.code}</span>
                      {!hidden && (
                        <span className="hidden text-[11px] font-semibold text-muted sm:inline tabular-nums">
                          · {formatRate(unitBs)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </fieldset>
            ) : (
              <Select
                aria-label="Moneda internacional"
                value={safeIntl}
                onChange={setIntlCode}
                options={intlCurrencies.map((c) => ({
                  value: c.code,
                  label: c.code,
                  hint: `${c.name} · 1 ${c.code} = ${formatRate(convert(1, c.code, vesCode, allCurrencies))} Bs.`,
                  icon: <CurrencyFlag code={c.code} className="size-4" />,
                }))}
              />
            )}
          </div>

          {/* Entrada de monto y resultado bidireccional Intl <-> VES */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
            <div className="rounded-2xl border border-border bg-surface-2 px-3.5 py-2.5 focus-within:border-primary focus-within:bg-surface">
              <label
                htmlFor="calc-modal-amount-input"
                className="flex items-center justify-between gap-2 text-[11px] font-bold text-muted"
              >
                <span>Monto ({safeFrom})</span>
                <span className="inline-flex items-center gap-1 text-text">
                  <CurrencyFlag code={safeFrom} className="size-3.5" />
                  {safeFrom}
                </span>
              </label>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-sm font-extrabold text-muted">{fromSymbol}</span>
                <input
                  id="calc-modal-amount-input"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  inputMode="decimal"
                  placeholder="0,00"
                  className="w-full min-w-0 bg-transparent text-lg font-extrabold text-text outline-none placeholder:text-faint"
                />
              </div>
            </div>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={toggleDirection}
                aria-label={`Invertir sentido: actualmente de ${safeFrom} a ${safeTo}`}
                title="Invertir entre moneda internacional y bolívares"
                className="focus-ring flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-2 text-muted transition-colors hover:border-primary/40 hover:text-primary"
              >
                <ArrowLeftRight className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-primary/25 bg-primary-soft/50 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-primary">
                <span>Resultado ({safeTo})</span>
                <span className="inline-flex items-center gap-1 text-text">
                  <CurrencyFlag code={safeTo} className="size-3.5" />
                  {safeTo}
                </span>
              </div>
              <div className="mt-1 text-lg font-black tracking-tight text-text tabular-nums">
                <Money value={converted} currency={safeTo} />
              </div>
            </div>
          </div>

          {/* Datos de pago y compartir */}
          <div className="rounded-2xl border border-border bg-surface-2/80 p-3.5">
            {paymentProfiles.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <Toggle
                      checked={includePayment}
                      onChange={setIncludePayment}
                      label="Incluir datos de pago"
                      description="Se adjuntan al copiar o compartir."
                    />
                  </div>
                  <Link
                    to="/settings#datos-pago"
                    onClick={onClose}
                    className="focus-ring inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-xs font-bold text-text transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    <WalletCards className="size-3.5" aria-hidden="true" />
                    Editar
                  </Link>
                </div>
                {includePayment && (
                  <>
                    {paymentProfiles.length > 1 && (
                      <Select
                        aria-label="Elegir cuenta o método de pago"
                        value={selectedProfile?.id ?? ''}
                        onChange={setSelectedProfileId}
                        options={paymentProfiles.map((p) => ({
                          value: p.id,
                          label: p.label,
                          hint: p.bank,
                        }))}
                      />
                    )}
                    {selectedProfile && (
                      <pre className="max-h-24 overflow-y-auto rounded-xl border border-border bg-surface px-3 py-2 font-sans text-xs leading-relaxed font-medium whitespace-pre-wrap text-text">
                        {hidden ? '••••••' : formatPaymentProfileLines(selectedProfile)}
                      </pre>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold text-text">Tus datos de pago</div>
                  <p className="mt-0.5 text-xs leading-relaxed font-medium text-muted">
                    Guarda tu Pago Móvil, cédula, teléfono o Zelle en Ajustes para enviarlos junto
                    al monto.
                  </p>
                </div>
                <Link
                  to="/settings#datos-pago"
                  onClick={onClose}
                  className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-xl bg-primary-soft px-3 py-1.5 text-xs font-extrabold text-primary transition-colors hover:bg-primary hover:text-primary-fg"
                >
                  <WalletCards className="size-3.5" aria-hidden="true" />
                  Configurar
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <Button
              variant="secondary"
              size="sm"
              className="flex-1 sm:flex-none"
              onClick={() => void copyMessage()}
            >
              {copied ? (
                <Check className="size-3.5 text-positive" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
            <Button size="sm" className="flex-1 sm:flex-none" onClick={() => void shareMessage()}>
              <Share2 className="size-3.5" aria-hidden="true" />
              Compartir
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
