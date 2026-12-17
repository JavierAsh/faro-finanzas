import { ArrowLeftRight, Calculator, Check, Copy, EyeOff, Share2, WalletCards } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HOME_CARD_DEFAULT } from '../lib/constants';
import { convert, formatMoney, formatRate, getCurrency, parseAmount, roundTo } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { PaymentProfile } from '../types';
import { CurrencyFlag } from './CurrencyFlag';
import { Money } from './Money';
import { Button } from './ui/Button';
import { Toggle } from './ui/Controls';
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

export function ConversionCalculatorCard() {
  const { state, updateSettings, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies.filter((c) => c.enabled);
  const hidden = appState.settings.hideBalances;
  const paymentProfiles = appState.settings.paymentProfiles ?? [];

  const defaultFrom = currencies.some((c) => c.code === 'USD')
    ? 'USD'
    : (currencies[0]?.code ?? 'USD');
  const defaultTo = currencies.some((c) => c.code === 'VES')
    ? 'VES'
    : (currencies.find((c) => c.code !== defaultFrom)?.code ?? defaultFrom);

  const [amountStr, setAmountStr] = useState('1');
  const [fromCode, setFromCode] = useState(defaultFrom);
  const [toCode, setToCode] = useState(defaultTo);
  const [includePayment, setIncludePayment] = useState(paymentProfiles.length > 0);
  const [selectedProfileId, setSelectedProfileId] = useState(paymentProfiles[0]?.id ?? '');
  const [copied, setCopied] = useState(false);

  const amount = parseAmount(amountStr);
  const safeFrom = currencies.some((c) => c.code === fromCode) ? fromCode : defaultFrom;
  const safeTo = currencies.some((c) => c.code === toCode) ? toCode : defaultTo;

  const converted = useMemo(() => {
    if (!(amount > 0)) return 0;
    return roundTo(convert(amount, safeFrom, safeTo, appState.settings.currencies), 2);
  }, [amount, safeFrom, safeTo, appState.settings.currencies]);

  const unitRate = convert(1, safeFrom, safeTo, appState.settings.currencies);
  const selectedProfile =
    paymentProfiles.find((p) => p.id === selectedProfileId) ?? paymentProfiles[0];

  const shareText = useMemo(() => {
    const sourceText = formatMoney(amount > 0 ? amount : 0, safeFrom, appState.settings.currencies);
    const targetText = formatMoney(converted, safeTo, appState.settings.currencies);
    const lines = [
      `Monto: ${targetText}`,
      `Equivalente a ${sourceText} (1 ${safeFrom} = ${formatRate(unitRate)} ${safeTo})`,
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
    unitRate,
    appState.settings.currencies,
    includePayment,
    selectedProfile,
  ]);

  const swapCurrencies = () => {
    setFromCode(safeTo);
    setToCode(safeFrom);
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

  const fromSymbol = getCurrency(safeFrom, appState.settings.currencies).symbol;

  return (
    <section className="card p-4 sm:p-5" aria-label="Calculadora de conversión y cobro rápido">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Calculator className="size-4.5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-text">
              Calculadora de conversión
            </h2>
            <p className="text-xs font-medium text-muted">
              Calcula y comparte el monto con tus datos de pago al instante.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/settings#datos-pago"
            className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-surface-2 px-2.5 text-xs font-bold text-text transition-colors hover:border-primary/40 hover:text-primary"
          >
            <WalletCards className="size-3.5" aria-hidden="true" />
            Datos de pago
          </Link>
          <button
            type="button"
            onClick={() => {
              const currentCards = appState.settings.homeCards ?? HOME_CARD_DEFAULT;
              updateSettings({
                showCalculatorOnHome: false,
                homeCards: currentCards.filter((id) => id !== 'calculator'),
              });
              toast('Calculadora ocultada. Puedes reactivarla en «Tarjetas en Inicio».', 'info');
            }}
            aria-label="Ocultar calculadora de Inicio"
            title="Ocultar calculadora de Inicio"
            className="focus-ring flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-text"
          >
            <EyeOff className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <div className="rounded-xl border border-border bg-surface-2 px-3 py-2 focus-within:border-primary focus-within:bg-surface">
              <label htmlFor="calc-amount-input" className="block text-[11px] font-bold text-muted">
                Monto ({safeFrom})
              </label>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="text-sm font-extrabold text-muted">{fromSymbol}</span>
                <input
                  id="calc-amount-input"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  inputMode="decimal"
                  placeholder="0,00"
                  className="w-full min-w-0 bg-transparent text-lg font-extrabold text-text outline-none placeholder:text-faint"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={swapCurrencies}
              aria-label="Invertir monedas"
              title="Invertir monedas"
              className="focus-ring mx-auto flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-2 text-muted transition-colors hover:border-primary/40 hover:text-primary"
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
            </button>

            <div className="rounded-xl border border-primary/20 bg-primary-soft/50 px-3.5 py-2">
              <div className="text-[11px] font-bold text-primary">Resultado ({safeTo})</div>
              <div className="mt-0.5 text-lg font-black tracking-tight text-text tabular-nums">
                <Money value={converted} currency={safeTo} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Select
              aria-label="Moneda origen"
              value={safeFrom}
              onChange={setFromCode}
              options={currencies.map((c) => ({
                value: c.code,
                label: c.code,
                hint: c.name,
                icon: <CurrencyFlag code={c.code} className="size-4" />,
              }))}
            />
            <Select
              aria-label="Moneda destino"
              value={safeTo}
              onChange={setToCode}
              options={currencies.map((c) => ({
                value: c.code,
                label: c.code,
                hint: c.name,
                icon: <CurrencyFlag code={c.code} className="size-4" />,
              }))}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted">
            <span>
              Tasa: 1 {safeFrom} = {hidden ? '••••••' : `${formatRate(unitRate)} ${safeTo}`}
            </span>
            <div className="flex w-full items-center gap-2 sm:w-auto">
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
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface-2/80 p-3.5 lg:col-span-5">
          {paymentProfiles.length > 0 ? (
            <div className="space-y-2.5">
              <Toggle
                checked={includePayment}
                onChange={setIncludePayment}
                label="Incluir datos de pago"
                description="Se adjuntan al copiar o compartir."
              />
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
            <div className="flex h-full flex-col justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-text">Tus datos de pago</div>
                <p className="mt-1 text-xs leading-relaxed font-medium text-muted">
                  Guarda tu Pago Móvil, cédula, teléfono o Zelle en Ajustes para enviarlos en un
                  toque junto con el monto calculado.
                </p>
              </div>
              <Link
                to="/settings#datos-pago"
                className="focus-ring inline-flex w-fit items-center gap-1 rounded-lg bg-primary-soft px-3 py-1.5 text-xs font-extrabold text-primary transition-colors hover:bg-primary hover:text-primary-fg"
              >
                Configurar datos de pago
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
