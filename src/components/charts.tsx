import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Currency } from '../types';
import type { CashflowPoint, CategorySlice, NetWorthPoint } from '../lib/finance';
import { formatCompact, formatMoney } from '../lib/utils';

interface TooltipItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

interface BaseTooltipProps {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string | number;
  currencies: Currency[];
  currency: string;
}

function TooltipShell({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-[var(--shadow-pop)]">
      {children}
    </div>
  );
}

function CashflowTooltip({ active, payload, label, currencies, currency }: BaseTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <TooltipShell>
      <div className="mb-1 font-extrabold text-text">{label}</div>
      <div className="space-y-0.5">
        {payload.map((item) => (
          <div key={String(item.name)} className="flex items-center gap-2 font-semibold text-muted">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span>{item.name === 'income' ? 'Ingresos' : 'Gastos'}:</span>
            <span className="ml-auto font-extrabold text-text">
              {formatMoney(item.value ?? 0, currency, currencies, { compact: true, abs: false })}
            </span>
          </div>
        ))}
      </div>
    </TooltipShell>
  );
}

function DonutTooltip({ active, payload, currencies, currency, total }: BaseTooltipProps & { total: number }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const slice = item.payload as unknown as CategorySlice | undefined;
  if (!slice) return null;
  return (
    <TooltipShell>
      <div className="flex items-center gap-2">
        <span>{slice.category.emoji}</span>
        <span className="font-extrabold text-text">{slice.category.name}</span>
      </div>
      <div className="mt-0.5 font-bold text-muted">
        {formatMoney(slice.amount, currency, currencies)} · {slice.pct.toFixed(0)}% de{' '}
        {formatMoney(total, currency, currencies, { compact: true })}
      </div>
    </TooltipShell>
  );
}

function NetWorthTooltip({ active, payload, label, currencies, currency }: BaseTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const value = Number(payload[0]?.value ?? 0);
  return (
    <TooltipShell>
      <div className="mb-0.5 font-extrabold text-text">{label}</div>
      <div className="font-bold text-muted">
        Patrimonio: <span className="text-text">{formatMoney(value, currency, currencies)}</span>
      </div>
    </TooltipShell>
  );
}

const axisTick = { fill: 'var(--muted)', fontSize: 11.5, fontWeight: 600 };

export function CashflowChart({
  data,
  currency,
  currencies,
}: {
  data: CashflowPoint[];
  currency: string;
  currencies: Currency[];
}) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -14, bottom: 0 }} barGap={4}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} dy={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            tickFormatter={(v: number) => formatCompact(v)}
            width={52}
          />
          <Tooltip
            cursor={{ fill: 'var(--surface-2)', radius: 8 }}
            content={<CashflowTooltip currencies={currencies} currency={currency} />}
          />
          <Bar dataKey="income" name="income" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={18} />
          <Bar dataKey="expense" name="expense" fill="var(--amber)" radius={[6, 6, 0, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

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
  return (
    <div className="relative h-[228px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="category.name"
            innerRadius="67%"
            outerRadius="92%"
            paddingAngle={2.5}
            cornerRadius={6}
            stroke="none"
          >
            {data.map((slice) => (
              <Cell key={slice.category.id} fill={slice.category.color} />
            ))}
          </Pie>
          <Tooltip content={<DonutTooltip currencies={currencies} currency={currency} total={total} />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[11px] font-bold tracking-wide text-faint uppercase">Total</span>
        <span className="mt-0.5 max-w-[120px] truncate text-xl font-extrabold tracking-tight text-text">
          {formatMoney(total, currency, currencies, { compact: true })}
        </span>
      </div>
    </div>
  );
}

export function NetWorthChart({
  data,
  currency,
  currencies,
}: {
  data: NetWorthPoint[];
  currency: string;
  currencies: Currency[];
}) {
  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 6, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="faroNetWorth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.32} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} dy={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            tickFormatter={(v: number) => formatCompact(v)}
            width={52}
          />
          <Tooltip content={<NetWorthTooltip currencies={currencies} currency={currency} />} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={2.6}
            fill="url(#faroNetWorth)"
            activeDot={{ r: 4.5, strokeWidth: 2, stroke: 'var(--surface)' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
