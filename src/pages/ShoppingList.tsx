import {
  Check,
  CheckCircle2,
  Mic,
  MicOff,
  Pencil,
  Plus,
  Receipt,
  ShoppingBasket,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AccountIcon, EmojiBadge } from '../components/AccountIcon';
import { CurrencyFlag } from '../components/CurrencyFlag';
import { Money } from '../components/Money';
import { Button } from '../components/ui/Button';
import { Field, ProgressBar } from '../components/ui/Controls';
import { ConfirmDialog, EmptyState } from '../components/ui/Feedback';
import { Modal, revealFormError } from '../components/ui/Modal';
import { Select } from '../components/ui/Select';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { cn, convert, formatMoney, parseAmount, roundTo } from '../lib/utils';
import { parseVoiceShoppingItem } from '../lib/voice';
import { useApp } from '../store/AppProvider';
import type { ShoppingItem, ShoppingList as ShoppingListType } from '../types';

const COMMON_UNITS = ['unid', 'kg', 'g', 'L', 'ml', 'paq', 'caja'];

/* ------------------------------- Modal: Crear / Editar lista ------------------------------- */

function ShoppingListModal({
  open,
  onClose,
  list,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  list: ShoppingListType | null;
  onSaved: (id: string) => void;
}) {
  const { state, saveShoppingList, deleteShoppingList, toast } = useApp();
  const appState = state!;
  const enabledCurrencies = appState.settings.currencies.filter((c) => c.enabled);
  const defaultCurrency = appState.settings.currencies.some((c) => c.code === 'USD' && c.enabled)
    ? 'USD'
    : appState.settings.baseCurrency;

  const [name, setName] = useState(list?.name ?? '');
  const [currency, setCurrency] = useState(list?.currency ?? defaultCurrency);
  const [budgetStr, setBudgetStr] = useState(list?.budget ? String(list.budget) : '');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const submit = () => {
    setError(null);
    if (!name.trim()) {
      setError('Escribe un nombre para la lista.');
      return;
    }
    const parsedBudget = parseAmount(budgetStr);
    const id = saveShoppingList(
      {
        name: name.trim(),
        currency,
        budget: parsedBudget > 0 ? roundTo(parsedBudget, 2) : undefined,
      },
      list?.id,
    );
    toast(list ? 'Lista actualizada.' : 'Lista de compras creada.', 'success');
    onSaved(id);
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={list ? 'Editar lista' : 'Nueva lista de compras'}
        subtitle="Calcula lo que llevas al carrito en tiempo real antes de pasar por caja."
        size="sm"
        footer={
          <div className="flex items-center gap-2.5">
            {list && (
              <Button
                variant="danger-soft"
                size="icon"
                aria-label="Eliminar lista"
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
              {list ? 'Guardar' : 'Crear lista'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="Nombre de la lista">
            <input
              className="field"
              placeholder="Ej. Supermercado semanal, Farmacia…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Moneda de precios">
              <Select
                aria-label="Moneda de precios"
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
            <Field label="Presupuesto (opcional)">
              <input
                className="field"
                placeholder="0,00"
                inputMode="decimal"
                aria-label="Presupuesto"
                value={budgetStr}
                onChange={(e) => setBudgetStr(e.target.value)}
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

      {list && (
        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => {
            deleteShoppingList(list.id);
            toast('Lista eliminada.', 'info');
            onClose();
          }}
          title="¿Eliminar lista?"
          message={`Se eliminará "${list.name}" con todos sus productos. Esta acción no afecta tus movimientos ya registrados.`}
          confirmLabel="Eliminar"
        />
      )}
    </>
  );
}

/* ------------------------------- Modal: Editar producto ------------------------------- */

function ShoppingItemModal({
  open,
  onClose,
  listId,
  item,
  currency,
}: {
  open: boolean;
  onClose: () => void;
  listId: string;
  item: ShoppingItem;
  currency: string;
}) {
  const { updateShoppingItem, deleteShoppingItem, toast } = useApp();
  const [name, setName] = useState(item.name);
  const [qtyStr, setQtyStr] = useState(String(item.qty));
  const [unit, setUnit] = useState(item.unit ?? 'unid');
  const [priceStr, setPriceStr] = useState(item.price > 0 ? String(item.price) : '');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    if (!name.trim()) {
      setError('Escribe el nombre del producto.');
      return;
    }
    const qty = parseAmount(qtyStr) || 1;
    const price = parseAmount(priceStr);
    updateShoppingItem(listId, item.id, {
      name: name.trim(),
      qty: qty > 0 ? qty : 1,
      unit: unit.trim() || undefined,
      price: price >= 0 ? price : 0,
    });
    toast('Producto actualizado.', 'success');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar producto"
      size="sm"
      footer={
        <div className="flex items-center gap-2.5">
          <Button
            variant="danger-soft"
            size="icon"
            aria-label="Eliminar producto"
            className="h-11 w-11"
            onClick={() => {
              deleteShoppingItem(listId, item.id);
              onClose();
            }}
          >
            <Trash2 className="h-[18px] w-[18px]" />
          </Button>
          <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={onClose}>
            Cancelar
          </Button>
          <Button className="h-11 flex-1" onClick={submit}>
            Guardar
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Producto">
          <input
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={70}
          />
        </Field>
        <div className="grid grid-cols-3 gap-2.5">
          <Field label="Cantidad">
            <input
              className="field"
              inputMode="decimal"
              aria-label="Cantidad"
              value={qtyStr}
              onChange={(e) => setQtyStr(e.target.value)}
            />
          </Field>
          <Field label="Unidad">
            <Select
              aria-label="Unidad"
              value={unit}
              onChange={setUnit}
              options={COMMON_UNITS.map((u) => ({ value: u, label: u }))}
            />
          </Field>
          <Field label={`Precio (${currency})`}>
            <input
              className="field"
              inputMode="decimal"
              placeholder="0,00"
              aria-label="Precio"
              value={priceStr}
              onChange={(e) => setPriceStr(e.target.value)}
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

/* ------------------------------- Modal: Registrar compra ------------------------------- */

function CheckoutShoppingModal({
  open,
  onClose,
  list,
  amount,
  itemCount,
  onlyChecked,
}: {
  open: boolean;
  onClose: () => void;
  list: ShoppingListType;
  amount: number;
  itemCount: number;
  onlyChecked: boolean;
}) {
  const { state, checkoutShoppingList } = useApp();
  const navigate = useNavigate();
  const appState = state!;
  const currencies = appState.settings.currencies;
  const activeAccounts = appState.accounts.filter((a) => !a.archived);
  const expenseCategories = appState.categories.filter((c) => c.type === 'expense');

  const defaultCat =
    expenseCategories.find((c) => c.id === 'cat-food')?.id ?? expenseCategories[0]?.id ?? '';
  const [accountId, setAccountId] = useState(
    activeAccounts.find((a) => a.currency === list.currency)?.id ?? activeAccounts[0]?.id ?? '',
  );
  const [categoryId, setCategoryId] = useState(defaultCat);

  const selectedAccount = activeAccounts.find((a) => a.id === accountId);
  const convertedAmount = selectedAccount
    ? roundTo(convert(amount, list.currency, selectedAccount.currency, currencies), 2)
    : amount;

  const confirm = () => {
    if (!selectedAccount) return;
    if (checkoutShoppingList(list.id, selectedAccount.id, categoryId)) {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar compra como egreso"
      subtitle={`${onlyChecked ? 'Productos en el carrito' : 'Todos los productos'} (${itemCount})`}
      size="sm"
      footer={
        activeAccounts.length === 0 ? (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              onClose();
              navigate('/accounts?new=1');
            }}
          >
            Crear cuenta primero
          </Button>
        ) : (
          <div className="flex items-center gap-2.5">
            <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={onClose}>
              Cancelar
            </Button>
            <Button className="h-11 flex-1" onClick={confirm}>
              Registrar egreso
            </Button>
          </div>
        )
      }
    >
      {activeAccounts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface-2 p-5 text-center text-sm font-medium text-muted">
          Necesitas al menos una cuenta activa para registrar el egreso.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface-2 p-4">
            <div className="text-[11px] font-bold tracking-wide text-muted uppercase">
              Total a descontar
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <Money
                value={amount}
                currency={list.currency}
                className="text-2xl font-black text-text"
              />
              {selectedAccount && selectedAccount.currency !== list.currency && (
                <span className="text-xs font-bold text-primary">
                  ≈ {formatMoney(convertedAmount, selectedAccount.currency, currencies)} en{' '}
                  {selectedAccount.name}
                </span>
              )}
            </div>
          </div>

          <Field label="Pagar desde cuenta">
            <Select
              aria-label="Pagar desde cuenta"
              value={accountId}
              onChange={setAccountId}
              options={activeAccounts.map((a) => ({
                value: a.id,
                label: a.name,
                hint: a.currency,
                icon: <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="sm" />,
              }))}
            />
          </Field>

          <Field label="Categoría">
            <Select
              aria-label="Categoría"
              value={categoryId}
              onChange={setCategoryId}
              searchable={expenseCategories.length > 8}
              options={expenseCategories.map((c) => ({
                value: c.id,
                label: c.name,
                icon: <EmojiBadge emoji={c.emoji} color={c.color} size="sm" />,
              }))}
            />
          </Field>
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------- Página principal ------------------------------- */

export default function ShoppingListPage() {
  const {
    state,
    addShoppingItem,
    toggleShoppingItem,
    deleteShoppingItem,
    clearCheckedShoppingItems,
    toast,
  } = useApp();
  const appState = state!;
  const lists = appState.shoppingLists ?? [];
  const currencies = appState.settings.currencies;

  const [selectedListId, setSelectedListId] = useState<string>(() => lists[0]?.id ?? '');
  const activeList = useMemo(
    () => lists.find((l) => l.id === selectedListId) ?? lists[0] ?? null,
    [lists, selectedListId],
  );

  // Modales
  const [listModalOpen, setListModalOpen] = useState(false);
  const [editingList, setEditingList] = useState<ShoppingListType | null>(null);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Formulario rápido de producto
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [itemUnit, setItemUnit] = useState('unid');
  const [itemPrice, setItemPrice] = useState('');

  const {
    supported: speechSupported,
    listening: speechListening,
    start: startSpeech,
    stop: stopSpeech,
  } = useSpeechDictation({
    lang: 'es-VE',
    onFinalTranscript: (spoken) => {
      const parsed = parseVoiceShoppingItem(spoken);
      if (parsed.name) setItemName(parsed.name);
      if (parsed.qty > 0) setItemQty(String(parsed.qty));
      if (parsed.unit) setItemUnit(parsed.unit);
      if (parsed.price > 0) setItemPrice(String(parsed.price));
      toast('Producto interpretado por voz.', 'info');
    },
  });

  const vesEnabled = currencies.some((c) => c.code === 'VES' && c.enabled);
  const usdEnabled = currencies.some((c) => c.code === 'USD' && c.enabled);

  const summary = useMemo(() => {
    if (!activeList) {
      return { total: 0, checked: 0, pending: 0, uncheckedItems: [], checkedItems: [] };
    }
    const uncheckedItems = activeList.items.filter((i) => !i.checked);
    const checkedItems = activeList.items.filter((i) => i.checked);
    const sum = (items: ShoppingItem[]) =>
      roundTo(
        items.reduce((acc, i) => acc + i.qty * i.price, 0),
        2,
      );
    const pending = sum(uncheckedItems);
    const checked = sum(checkedItems);
    return {
      total: roundTo(pending + checked, 2),
      checked,
      pending,
      uncheckedItems,
      checkedItems,
    };
  }, [activeList]);

  const handleQuickAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!activeList) return;
    if (!itemName.trim()) {
      toast('Escribe el nombre del producto.', 'error');
      return;
    }
    const qty = parseAmount(itemQty);
    const price = parseAmount(itemPrice);
    addShoppingItem(activeList.id, {
      name: itemName.trim(),
      qty: qty > 0 ? qty : 1,
      unit: itemUnit.trim() || undefined,
      price: price >= 0 ? price : 0,
    });
    setItemName('');
    setItemQty('1');
    setItemPrice('');
  };

  const openNewList = () => {
    setEditingList(null);
    setListModalOpen(true);
  };

  const openEditList = (list: ShoppingListType) => {
    setEditingList(list);
    setListModalOpen(true);
  };

  const checkoutTargetAmount = summary.checkedItems.length > 0 ? summary.checked : summary.total;
  const checkoutTargetCount =
    summary.checkedItems.length > 0 ? summary.checkedItems.length : (activeList?.items.length ?? 0);

  const budgetPct =
    activeList?.budget && activeList.budget > 0
      ? Math.min(100, (summary.total / activeList.budget) * 100)
      : 0;
  const overBudget = Boolean(
    activeList?.budget && activeList.budget > 0 && summary.total > activeList.budget,
  );

  const renderRefEquiv = (amount: number, currency: string) => {
    if (!(amount > 0)) return null;
    if (currency !== 'VES' && vesEnabled) {
      return formatMoney(convert(amount, currency, 'VES', currencies), 'VES', currencies);
    }
    if (currency !== 'USD' && usdEnabled) {
      return formatMoney(convert(amount, currency, 'USD', currencies), 'USD', currencies);
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Cabecera y selector de listas */}
      <div
        data-tour="tour-shopping-lists"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-wrap items-center gap-2">
          {lists.map((list) => {
            const selected = list.id === activeList?.id;
            return (
              <button
                key={list.id}
                type="button"
                onClick={() => setSelectedListId(list.id)}
                className={cn(
                  'focus-ring inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition-all sm:min-h-0',
                  selected
                    ? 'border-primary bg-primary text-primary-fg shadow-xs'
                    : 'border-border bg-surface text-text hover:border-border-strong',
                )}
              >
                <ShoppingBasket className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="max-w-44 truncate">{list.name}</span>
                <span
                  className={cn(
                    'rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                    selected ? 'bg-white/20 text-white' : 'bg-surface-2 text-muted',
                  )}
                >
                  {list.items.length}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeList && (
            <Button variant="secondary" size="sm" onClick={() => openEditList(activeList)}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Editar lista
            </Button>
          )}
          <Button size="sm" onClick={openNewList}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Nueva lista
          </Button>
        </div>
      </div>

      {!activeList ? (
        <div className="card p-4">
          <EmptyState
            icon={<ShoppingCart className="size-7" />}
            title="Sin listas de compras"
            description="Arma tu lista del mercado estilo Rial, controla el monto en vivo en divisas o bolívares y registra el egreso con un toque."
            action={
              <Button onClick={openNewList}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Crear primera lista
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {/* Resumen estilo Rial */}
          <section className="card p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-primary/20 bg-primary-soft/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-wide text-primary uppercase">
                    En el carrito ({summary.checkedItems.length})
                  </span>
                  <CurrencyFlag code={activeList.currency} className="size-4" />
                </div>
                <Money
                  value={summary.checked}
                  currency={activeList.currency}
                  className="mt-1.5 block text-2xl font-black tracking-tight text-text"
                />
                {renderRefEquiv(summary.checked, activeList.currency) && (
                  <span className="mt-0.5 block text-xs font-bold text-muted tabular-nums">
                    ≈ {renderRefEquiv(summary.checked, activeList.currency)}
                  </span>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-surface-2 p-4">
                <span className="text-[11px] font-extrabold tracking-wide text-muted uppercase">
                  Por comprar ({summary.uncheckedItems.length})
                </span>
                <Money
                  value={summary.pending}
                  currency={activeList.currency}
                  className="mt-1.5 block text-2xl font-black tracking-tight text-text"
                />
                {renderRefEquiv(summary.pending, activeList.currency) && (
                  <span className="mt-0.5 block text-xs font-bold text-muted tabular-nums">
                    ≈ {renderRefEquiv(summary.pending, activeList.currency)}
                  </span>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-surface-2 p-4">
                <span className="text-[11px] font-extrabold tracking-wide text-muted uppercase">
                  Total estimado ({activeList.items.length})
                </span>
                <Money
                  value={summary.total}
                  currency={activeList.currency}
                  className={cn(
                    'mt-1.5 block text-2xl font-black tracking-tight',
                    overBudget ? 'text-danger' : 'text-text',
                  )}
                />
                {renderRefEquiv(summary.total, activeList.currency) && (
                  <span className="mt-0.5 block text-xs font-bold text-muted tabular-nums">
                    ≈ {renderRefEquiv(summary.total, activeList.currency)}
                  </span>
                )}
              </div>
            </div>

            {activeList.budget && activeList.budget > 0 && (
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                  <span className={overBudget ? 'text-danger' : 'text-muted'}>
                    Presupuesto:{' '}
                    <Money
                      value={activeList.budget}
                      currency={activeList.currency}
                      className="font-extrabold text-text"
                    />
                  </span>
                  <span className={overBudget ? 'text-danger' : 'text-primary'}>
                    {overBudget
                      ? `Excedido por ${formatMoney(summary.total - activeList.budget, activeList.currency, currencies)}`
                      : `${Math.round(budgetPct)}% usado`}
                  </span>
                </div>
                <ProgressBar
                  label={`Presupuesto de ${activeList.name}`}
                  value={budgetPct}
                  color={overBudget ? 'var(--danger)' : 'var(--primary)'}
                  height={8}
                />
              </div>
            )}

            {/* Barra de acciones */}
            {activeList.items.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 pt-4">
                <div className="text-xs font-semibold text-muted">
                  {summary.checkedItems.length > 0
                    ? `${summary.checkedItems.length} producto${summary.checkedItems.length === 1 ? '' : 's'} listo${summary.checkedItems.length === 1 ? '' : 's'} para pagar.`
                    : 'Marca productos conforme los agregas al carrito.'}
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  {summary.checkedItems.length > 0 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1 sm:flex-none"
                      onClick={() => {
                        clearCheckedShoppingItems(activeList.id);
                        toast('Productos marcados eliminados.', 'info');
                      }}
                    >
                      Limpiar carrito
                    </Button>
                  )}
                  <Button
                    size="sm"
                    className="w-full sm:w-auto"
                    disabled={!(checkoutTargetAmount > 0)}
                    onClick={() => setCheckoutOpen(true)}
                  >
                    <Receipt className="h-4 w-4" aria-hidden="true" />
                    Registrar compra (
                    {formatMoney(checkoutTargetAmount, activeList.currency, currencies)})
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Agregar producto rápido */}
          <section data-tour="tour-shopping-items" className="card p-4 sm:p-5">
            <form onSubmit={handleQuickAdd} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="flex items-center gap-2 sm:col-span-5">
                <input
                  className="field h-11 min-w-0 flex-1"
                  placeholder="Agregar producto (ej. Harina PAN, Queso…)"
                  aria-label="Nombre del producto"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  maxLength={70}
                />
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => (speechListening ? stopSpeech() : startSpeech())}
                    aria-label={
                      speechListening ? 'Detener dictado de producto' : 'Dictar producto por voz'
                    }
                    title="Dictar producto (ej. 2 kilos de harina a 1,50)"
                    className={cn(
                      'focus-ring flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors',
                      speechListening
                        ? 'border-danger/40 bg-danger-soft text-danger'
                        : 'border-border bg-surface-2 text-muted hover:border-primary/40 hover:text-primary',
                    )}
                  >
                    {speechListening ? (
                      <MicOff className="size-4.5" aria-hidden="true" />
                    ) : (
                      <Mic className="size-4.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:col-span-5 sm:grid-cols-3">
                <input
                  size={1}
                  className="field h-11 min-w-0 text-center"
                  placeholder="Cant."
                  inputMode="decimal"
                  aria-label="Cantidad"
                  value={itemQty}
                  onChange={(e) => setItemQty(e.target.value)}
                />
                <Select
                  aria-label="Unidad"
                  value={itemUnit}
                  onChange={setItemUnit}
                  options={COMMON_UNITS.map((u) => ({ value: u, label: u }))}
                />
                <input
                  size={1}
                  className="field col-span-2 h-11 min-w-0 sm:col-span-1"
                  placeholder={`Precio ${activeList.currency}`}
                  inputMode="decimal"
                  aria-label="Precio unitario"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="h-11 w-full">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Agregar
                </Button>
              </div>
            </form>
          </section>

          {/* Productos por comprar */}
          <section className="card overflow-hidden">
            <div className="border-b border-border/70 px-4 py-3 sm:px-5">
              <h2 className="text-sm font-extrabold tracking-tight text-text">
                Por comprar ({summary.uncheckedItems.length})
              </h2>
            </div>
            {summary.uncheckedItems.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm font-medium text-muted">
                {activeList.items.length === 0
                  ? 'Agrega productos arriba para empezar a calcular tu compra.'
                  : 'Ya agregaste todos los productos de esta lista al carrito.'}
              </div>
            ) : (
              <ul className="divide-y divide-border/70">
                {summary.uncheckedItems.map((item) => {
                  const subtotal = roundTo(item.qty * item.price, 2);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2/60 sm:px-5"
                    >
                      <button
                        type="button"
                        aria-label={`Marcar ${item.name} como comprado`}
                        onClick={() => toggleShoppingItem(activeList.id, item.id)}
                        className="focus-ring group -ml-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl sm:ml-0 sm:h-8 sm:w-8"
                      >
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-border-strong bg-surface transition-colors group-hover:border-primary" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="truncate text-[14px] font-bold text-text">{item.name}</div>
                        <div className="mt-0.5 text-[11.5px] font-semibold text-muted tabular-nums">
                          {item.qty} {item.unit ?? 'unid'}
                          {item.price > 0
                            ? ` × ${formatMoney(item.price, activeList.currency, currencies)}`
                            : ' · Sin precio'}
                        </div>
                      </button>
                      <div className="shrink-0 text-right">
                        <Money
                          value={subtotal}
                          currency={activeList.currency}
                          className="text-sm font-extrabold text-text tabular-nums"
                        />
                      </div>
                      <button
                        type="button"
                        aria-label={`Editar ${item.name}`}
                        onClick={() => setEditingItem(item)}
                        className="focus-ring flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-text sm:h-8 sm:w-8 sm:rounded-lg"
                      >
                        <Pencil className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar ${item.name}`}
                        onClick={() => deleteShoppingItem(activeList.id, item.id)}
                        className="focus-ring flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger sm:h-8 sm:w-8 sm:rounded-lg"
                      >
                        <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* En el carrito */}
          {summary.checkedItems.length > 0 && (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-border/70 px-4 py-3 sm:px-5">
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold tracking-tight text-positive">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  En el carrito ({summary.checkedItems.length})
                </h2>
                <Money
                  value={summary.checked}
                  currency={activeList.currency}
                  className="text-sm font-black text-positive tabular-nums"
                />
              </div>
              <ul className="divide-y divide-border/70">
                {summary.checkedItems.map((item) => {
                  const subtotal = roundTo(item.qty * item.price, 2);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 bg-surface-2/40 px-4 py-3 sm:px-5"
                    >
                      <button
                        type="button"
                        aria-label={`Desmarcar ${item.name}`}
                        onClick={() => toggleShoppingItem(activeList.id, item.id)}
                        className="focus-ring -ml-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl sm:ml-0 sm:h-8 sm:w-8"
                      >
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-positive text-white">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        className="min-w-0 flex-1 cursor-pointer text-left opacity-70"
                      >
                        <div className="truncate text-[14px] font-bold text-text line-through">
                          {item.name}
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-semibold text-muted tabular-nums">
                          {item.qty} {item.unit ?? 'unid'}
                          {item.price > 0
                            ? ` × ${formatMoney(item.price, activeList.currency, currencies)}`
                            : ''}
                        </div>
                      </button>
                      <Money
                        value={subtotal}
                        currency={activeList.currency}
                        className="shrink-0 text-sm font-bold text-muted tabular-nums"
                      />
                      <button
                        type="button"
                        aria-label={`Eliminar ${item.name}`}
                        onClick={() => deleteShoppingItem(activeList.id, item.id)}
                        className="focus-ring flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger sm:h-8 sm:w-8 sm:rounded-lg"
                      >
                        <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}

      {listModalOpen && (
        <ShoppingListModal
          key={editingList?.id ?? 'new-shopping-list'}
          open={listModalOpen}
          onClose={() => setListModalOpen(false)}
          list={editingList}
          onSaved={(id) => setSelectedListId(id)}
        />
      )}

      {activeList && editingItem && (
        <ShoppingItemModal
          key={editingItem.id}
          open={Boolean(editingItem)}
          onClose={() => setEditingItem(null)}
          listId={activeList.id}
          item={editingItem}
          currency={activeList.currency}
        />
      )}

      {activeList && checkoutOpen && (
        <CheckoutShoppingModal
          key={`${activeList.id}-${checkoutTargetCount}`}
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          list={activeList}
          amount={checkoutTargetAmount}
          itemCount={checkoutTargetCount}
          onlyChecked={summary.checkedItems.length > 0}
        />
      )}
    </div>
  );
}
