import { Pencil, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmojiBadge } from '../components/AccountIcon';
import { CategoryModal } from '../components/CategoryModal';
import { Button } from '../components/ui/Button';
import { Segmented } from '../components/ui/Controls';
import { useApp } from '../store/AppProvider';
import type { Category, CategoryType } from '../types';

export default function Categories() {
  const { state } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState<CategoryType>('expense');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const state0 = state!;

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of state0.transactions) {
      if (t.categoryId) map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + 1);
    }
    return map;
  }, [state0.transactions]);

  const list = state0.categories.filter((c) => c.type === tab);

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (c: Category) => {
    setEditing(c);
    setModalOpen(true);
  };

  return (
    <div className="animate-fade-up space-y-5">
      <div
        data-tour="tour-categories-header"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <Segmented<CategoryType>
          value={tab}
          onChange={setTab}
          className="sm:max-w-xs"
          options={[
            { value: 'expense', label: 'Egresos' },
            { value: 'income', label: 'Ingresos' },
          ]}
        />
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          Nueva categoría
        </Button>
      </div>

      <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-text">
        Categorías de {tab === 'expense' ? 'egresos' : 'ingresos'}
        <span className="rounded-lg bg-primary-soft px-2 py-1 text-xs font-bold text-primary">
          {list.length}
        </span>
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {list.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => openEdit(c)}
            className="card focus-ring group flex cursor-pointer items-center min-w-0 gap-3 p-4 text-left transition-colors hover:border-primary/50"
          >
            <EmojiBadge emoji={c.emoji} color={c.color} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="wrap-anywhere text-sm leading-tight font-extrabold text-text">
                {c.name}
              </div>
              <div className="mt-1 text-xs font-semibold text-muted">
                {counts.get(c.id) ?? 0} movimiento{counts.get(c.id) === 1 ? '' : 's'}
              </div>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint transition-colors group-hover:bg-surface-2 group-hover:text-text">
              <Pencil className="h-4 w-4" />
            </span>
          </button>
        ))}

        <button
          type="button"
          onClick={openNew}
          className="focus-ring flex min-h-[84px] cursor-pointer items-center justify-center gap-2 rounded-[1.25rem] border border-dashed border-primary/35 bg-primary-soft/40 p-4 text-primary transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
        >
          <Plus className="h-4 w-4" />
          <span className="text-[13px] font-extrabold">Agregar categoría</span>
        </button>
      </div>

      <CategoryModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        category={editing}
        defaultType={tab}
      />
    </div>
  );
}
