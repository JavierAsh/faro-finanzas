import { useEffect, useRef, useState } from 'react';
import type {
  CashflowPoint,
  CategorySlice,
  NetWorthPoint,
  VesEvolutionPoint,
} from '../lib/finance';
import { formatCompact, formatMoney, formatRate } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Currency } from '../types';
import { Money } from './Money';

/**
 * Gráficos ligeros hechos con HTML/CSS y SVG nativo (sin librerías externas).
 * Mantienen el diseño y evitan cargar ~130 KB gzip de JavaScript en móvil.
 */

function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return factor * magnitude;
}

function useContainerWidth<T extends HTMLElement>(fallback = 520) {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth(next);
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}

/* ------------------------------- Flujo de caja ------------------------------- */

export function CashflowChart({ data, currency }: { data: CashflowPoint[]; currency: string }) {
  const hidden = useApp().state?.settings.hideBalances;
  const [ref, width] = useContainerWidth<HTMLFieldSetElement>();
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!active) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null);
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [active]);
  const narrow = (width - 48) / data.length < 36;
  const maxValue = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const step = niceStep(maxValue / 4);
  const top = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  return (
    <fieldset ref={ref} className="relative my-3 h-[240px] w-full" aria-label="Ingresos y egresos">
      <div className="absolute top-0 bottom-7 left-0 w-11">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-1.5 translate-y-1/2 text-[11px] font-semibold text-muted tabular-nums"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {hidden ? '•••' : formatCompact(tick)}
          </span>
        ))}
      </div>

      <div className="absolute top-0 right-0 bottom-7 left-11">
        {ticks.map((tick) => (
          <div
            key={tick}
            className="absolute right-0 left-0 border-t border-dashed border-border"
            style={{ bottom: `${(tick / top) * 100}%` }}
          />
        ))}

        <div className="absolute inset-0 flex items-end">
          {data.map((d, index) => {
            const incomeHeight = top > 0 ? Math.min(100, (Math.max(0, d.income) / top) * 100) : 0;
            const expenseHeight = top > 0 ? Math.min(100, (Math.max(0, d.expense) / top) * 100) : 0;
            return (
              <button
                key={d.key}
                type="button"
                className="focus-ring flex h-full min-w-0 flex-1 cursor-pointer items-end justify-center gap-[6%] rounded-lg hover:bg-primary-soft/40"
                onPointerEnter={() => setActive(d.key)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(d.key)}
                onBlur={() => setActive(null)}
                onClick={(event) => {
                  event.currentTarget.focus();
                  setActive(d.key);
                }}
              >
                <span
                  className={
                    active === d.key
                      ? 'pointer-events-none absolute top-1 z-10 flex w-max max-w-full flex-col gap-1 rounded-xl border border-border bg-surface px-3 py-2 text-left text-xs font-semibold text-muted shadow-[var(--shadow-pop)]'
                      : 'sr-only'
                  }
                  style={
                    active === d.key
                      ? index >= data.length - 2
                        ? { right: 0 }
                        : index <= 1
                          ? { left: 0 }
                          : {
                              left: `${((index + 0.5) / data.length) * 100}%`,
                              transform: 'translateX(-50%)',
                            }
                      : undefined
                  }
                >
                  <span className="font-extrabold text-text">{d.label}</span>
                  <span>
                    Ingresos{' '}
                    <Money
                      className="font-extrabold text-text"
                      value={d.income}
                      currency={currency}
                    />
                  </span>
                  <span>
                    Egresos{' '}
                    <Money
                      className="font-extrabold text-text"
                      value={d.expense}
                      currency={currency}
                    />
                  </span>
                </span>
                <span
                  className="w-[32%] max-w-5 rounded-t-md bg-primary"
                  style={{ height: `${incomeHeight}%`, minHeight: d.income > 0 ? 2 : 0 }}
                />
                <span
                  className="w-[32%] max-w-5 rounded-t-md bg-outflow"
                  style={{ height: `${expenseHeight}%`, minHeight: d.expense > 0 ? 2 : 0 }}
                />
              </button>
            );
          })}
        </div>

        <div className="absolute right-0 -bottom-7 left-0 flex">
          {data.map((d, index) => (
            <div
              key={d.key}
              className="min-w-0 flex-1 text-center text-[11px] font-semibold text-muted"
            >
              {narrow && index % 2 !== 0 ? '' : d.label}
            </div>
          ))}
        </div>
      </div>
    </fieldset>
  );
}

/* ------------------------------- Dona por categoría ------------------------------- */

export function CategoryDonut({
  data,
  total,
  currency,
  currencies,
}: {
  data: CategorySlice[];
  total: number;
  currency: string;
  currencies: Currency[];
}) {
  const hidden = useApp().state?.settings.hideBalances;
  const summary = data
    .map((s) =>
      hidden
        ? `${s.category.name} ${s.pct.toFixed(0)}%`
        : `${s.category.name} ${s.pct.toFixed(0)}% (${formatMoney(s.amount, currency, currencies)})`,
    )
    .join('; ');
  let cumulative = 0;

  return (
    <div className="relative mx-auto h-[198px] w-full max-w-[260px]">
      <svg
        viewBox="0 0 200 200"
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={`Egresos por categoría. ${summary}`}
      >
        <circle cx="100" cy="100" r="78" fill="none" stroke="var(--surface-2)" strokeWidth="26" />
        {data.map((slice) => {
          const pct = Math.max(0, Math.min(100, slice.pct));
          const visible = pct === 100 ? 100 : pct > 0 ? Math.max(pct - 0.8, 0.2) : 0;
          const offset = cumulative;
          cumulative += pct;
          return (
            <circle
              key={slice.category.id}
              cx="100"
              cy="100"
              r="78"
              fill="none"
              stroke={slice.category.color}
              strokeWidth="26"
              pathLength={100}
              strokeDasharray={`${visible} ${Math.max(0, 100 - visible)}`}
              strokeDashoffset={-offset}
            >
              <title>
                {slice.category.name}:{' '}
                {hidden ? '••••••' : formatMoney(slice.amount, currency, currencies)} (
                {slice.pct.toFixed(0)}%)
              </title>
            </circle>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[11px] font-bold tracking-wide text-faint uppercase">Total</span>
        <span className="mt-0.5 max-w-[120px] truncate text-xl font-extrabold tracking-tight text-text">
          <Money value={total} currency={currency} compact={Math.abs(total) >= 10000} />
        </span>
      </div>
    </div>
  );
}

/* ------------------------------- Evolución del saldo total ------------------------------- */

export function NetWorthChart({
  data,
  currency,
  currencies,
}: {
  data: NetWorthPoint[];
  currency: string;
  currencies: Currency[];
}) {
  const hidden = useApp().state?.settings.hideBalances;
  const [containerRef, width] = useContainerWidth<HTMLDivElement>();
  const height = 230;
  const margin = { top: 12, right: 12, bottom: 28, left: 48 };
  const plotWidth = Math.max(80, width - margin.left - margin.right);
  const plotHeight = height - margin.top - margin.bottom;

  const values = data.map((d) => d.value);
  const rawMax = Math.max(1, ...values);
  const rawMin = Math.min(0, ...values);
  const step = niceStep((rawMax - rawMin) / 4);
  const top = Math.ceil(rawMax / step) * step || step * 4;
  const bottom = Math.floor(rawMin / step) * step;
  const range = Math.max(1e-9, top - bottom);
  const ticks: number[] = [];
  for (let tick = bottom; tick <= top + step / 2; tick += step)
    ticks.push(Math.round(tick * 1e6) / 1e6);

  const x = (index: number) =>
    data.length <= 1
      ? margin.left + plotWidth / 2
      : margin.left + (plotWidth * index) / (data.length - 1);
  const y = (value: number) => margin.top + plotHeight * (1 - (value - bottom) / range);

  const linePath = data
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`,
    )
    .join(' ');
  const baseY = y(bottom);
  const areaPath =
    data.length > 0
      ? `${linePath} L ${x(data.length - 1).toFixed(1)} ${baseY.toFixed(1)} L ${x(0).toFixed(1)} ${baseY.toFixed(1)} Z`
      : '';
  const labelEvery = Math.max(1, Math.ceil(data.length / (width < 420 ? 6 : 12)));
  const summary = hidden
    ? 'Montos ocultos'
    : data.map((d) => `${d.label}: ${formatMoney(d.value, currency, currencies)}`).join('; ');

  return (
    <div
      ref={containerRef}
      className="h-[230px] w-full"
      role="img"
      aria-label={`Evolución del saldo total. ${summary}`}
    >
      <svg width={width} height={height} className="block max-w-full overflow-visible">
        <title>Evolución del saldo total</title>
        <defs>
          <linearGradient id="mareaNetWorth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={margin.left}
              x2={margin.left + plotWidth}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <text
              x={margin.left - 8}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              fill="var(--muted)"
              fontSize="11"
              fontWeight="600"
            >
              {hidden ? '•••' : formatCompact(tick)}
            </text>
          </g>
        ))}

        {areaPath && <path d={areaPath} fill="url(#mareaNetWorth)" />}
        {data.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {data.map((point, index) => (
          <g key={point.key}>
            {index % labelEvery === 0 || index === data.length - 1 ? (
              <text
                x={x(index)}
                y={height - 6}
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="11.5"
                fontWeight="600"
              >
                {point.label}
              </text>
            ) : null}
            {index === data.length - 1 && (
              <circle
                cx={x(index)}
                cy={y(point.value)}
                r="4.5"
                fill="var(--primary)"
                stroke="var(--surface)"
                strokeWidth="2"
              />
            )}
            <circle cx={x(index)} cy={y(point.value)} r="12" fill="transparent">
              <title>
                {point.label}: {hidden ? '••••••' : formatMoney(point.value, currency, currencies)}
              </title>
            </circle>
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------- Bolívares vs tasa por día ------------------------------- */

export function VesRateLineChart({
  data,
  targetCurrency,
  currencies,
}: {
  data: VesEvolutionPoint[];
  targetCurrency: string;
  currencies: Currency[];
}) {
  const hidden = useApp().state?.settings.hideBalances;
  const [containerRef, width] = useContainerWidth<HTMLDivElement>();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const height = 248;
  const margin = { top: 18, right: 52, bottom: 28, left: 52 };
  const plotWidth = Math.max(80, width - margin.left - margin.right);
  const plotHeight = height - margin.top - margin.bottom;

  const targetValues = data.map((d) => d.convertedValue);
  const vesValues = data.map((d) => d.vesBalance);

  const targetMax = Math.max(1, ...targetValues);
  const targetMin = Math.min(0, ...targetValues);
  const targetRange = Math.max(1e-9, targetMax - targetMin);

  const vesMax = Math.max(1, ...vesValues);
  const vesMin = Math.min(0, ...vesValues);
  const vesRange = Math.max(1e-9, vesMax - vesMin);

  const x = (index: number) =>
    data.length <= 1
      ? margin.left + plotWidth / 2
      : margin.left + (plotWidth * index) / (data.length - 1);

  const yTarget = (val: number) => margin.top + plotHeight * (1 - (val - targetMin) / targetRange);
  const yVes = (val: number) => margin.top + plotHeight * (1 - (val - vesMin) / vesRange);

  const targetLine = data
    .map(
      (p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${yTarget(p.convertedValue).toFixed(1)}`,
    )
    .join(' ');
  const vesLine = data
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${yVes(p.vesBalance).toFixed(1)}`)
    .join(' ');

  const targetArea =
    data.length > 0
      ? `${targetLine} L ${x(data.length - 1).toFixed(1)} ${(margin.top + plotHeight).toFixed(1)} L ${x(0).toFixed(1)} ${(margin.top + plotHeight).toFixed(1)} Z`
      : '';

  const labelEvery = Math.max(1, Math.ceil(data.length / (width < 460 ? 5 : 8)));
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];
  const activePoint = activeIdx !== null ? data[activeIdx] : null;

  return (
    <div ref={containerRef} className="relative w-full">
      {activePoint && (
        <div
          aria-live="polite"
          className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs"
        >
          <span className="font-extrabold text-text">{activePoint.label}</span>
          <div className="flex flex-wrap items-center gap-3 font-semibold text-muted">
            <span>
              Bs.:{' '}
              <strong className="text-amber">
                {hidden ? '••••••' : formatMoney(activePoint.vesBalance, 'VES', currencies)}
              </strong>
            </span>
            <span>
              En {targetCurrency}:{' '}
              <strong className="text-primary">
                {hidden
                  ? '••••••'
                  : formatMoney(activePoint.convertedValue, targetCurrency, currencies)}
              </strong>
            </span>
            <span>
              Tasa:{' '}
              <strong className="text-text">
                {hidden ? '••••••' : `Bs. ${formatRate(activePoint.rate)}`}
              </strong>
            </span>
          </div>
        </div>
      )}

      <div className="relative h-[248px] w-full">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Comparativa diaria de bolívares frente a ${targetCurrency}`}
          className="block max-w-full overflow-visible"
        >
          <title>Comparativa diaria de bolívares frente a {targetCurrency}</title>
          <defs>
            <linearGradient id="mareaVesRate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {gridSteps.map((ratio) => {
            const py = margin.top + plotHeight * (1 - ratio);
            const leftVal = targetMin + targetRange * ratio;
            const rightVal = vesMin + vesRange * ratio;
            return (
              <g key={ratio}>
                <line
                  x1={margin.left}
                  x2={margin.left + plotWidth}
                  y1={py}
                  y2={py}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <text
                  x={margin.left - 8}
                  y={py}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fill="var(--primary)"
                  fontSize="10.5"
                  fontWeight="700"
                >
                  {hidden ? '•••' : formatCompact(leftVal)}
                </text>
                <text
                  x={margin.left + plotWidth + 8}
                  y={py}
                  textAnchor="start"
                  dominantBaseline="middle"
                  fill="var(--amber)"
                  fontSize="10.5"
                  fontWeight="700"
                >
                  {hidden ? '•••' : formatCompact(rightVal)}
                </text>
              </g>
            );
          })}

          {targetArea && <path d={targetArea} fill="url(#mareaVesRate)" />}
          {data.length > 1 && (
            <>
              <path
                d={vesLine}
                fill="none"
                stroke="var(--amber)"
                strokeWidth="2.2"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={targetLine}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {data.map((point, index) => {
            const cx = x(index);
            const cyTarget = yTarget(point.convertedValue);
            const cyVes = yVes(point.vesBalance);
            const isActive = activeIdx === index;
            return (
              <g key={point.date}>
                {(index % labelEvery === 0 || index === data.length - 1) && (
                  <text
                    x={cx}
                    y={height - 6}
                    textAnchor="middle"
                    fill="var(--muted)"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {point.label}
                  </text>
                )}
                {(isActive || index === data.length - 1) && (
                  <>
                    <circle
                      cx={cx}
                      cy={cyVes}
                      r={isActive ? 4.5 : 3.5}
                      fill="var(--amber)"
                      stroke="var(--surface)"
                      strokeWidth="2"
                    />
                    <circle
                      cx={cx}
                      cy={cyTarget}
                      r={isActive ? 5 : 4}
                      fill="var(--primary)"
                      stroke="var(--surface)"
                      strokeWidth="2"
                    />
                  </>
                )}
                {isActive && (
                  <line
                    x1={cx}
                    x2={cx}
                    y1={margin.top}
                    y2={margin.top + plotHeight}
                    stroke="var(--border)"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {data.length > 0 && (
          <div
            role="slider"
            tabIndex={0}
            aria-label={`Explorar días de bolívares frente a ${targetCurrency}`}
            aria-valuemin={0}
            aria-valuemax={Math.max(0, data.length - 1)}
            aria-valuenow={activeIdx ?? data.length - 1}
            aria-valuetext={
              activePoint
                ? `${activePoint.label}: ${hidden ? 'saldo oculto' : `${formatMoney(activePoint.vesBalance, 'VES', currencies)} equivalentes a ${formatMoney(activePoint.convertedValue, targetCurrency, currencies)}`}`
                : undefined
            }
            className="focus-ring absolute touch-pan-y cursor-crosshair rounded-lg"
            style={{
              left: margin.left,
              width: plotWidth,
              top: margin.top,
              height: plotHeight,
            }}
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0) return;
              const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
              const idx = Math.min(
                data.length - 1,
                Math.max(0, Math.round(ratio * (data.length - 1))),
              );
              setActiveIdx(idx);
            }}
            onPointerMove={(e) => {
              if (e.pointerType === 'touch' && e.buttons === 0) return;
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0) return;
              const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
              const idx = Math.min(
                data.length - 1,
                Math.max(0, Math.round(ratio * (data.length - 1))),
              );
              setActiveIdx(idx);
            }}
            onPointerLeave={() => setActiveIdx(null)}
            onFocus={() => setActiveIdx((prev) => prev ?? data.length - 1)}
            onBlur={() => setActiveIdx(null)}
            onKeyDown={(e) => {
              const cur = activeIdx ?? data.length - 1;
              if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx(Math.max(0, cur - 1));
              } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx(Math.min(data.length - 1, cur + 1));
              } else if (e.key === 'Home') {
                e.preventDefault();
                setActiveIdx(0);
              } else if (e.key === 'End') {
                e.preventDefault();
                setActiveIdx(data.length - 1);
              }
            }}
          />
        )}
      </div>
    </div>
  );
}
