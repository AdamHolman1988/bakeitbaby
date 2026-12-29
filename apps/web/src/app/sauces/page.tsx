'use client';

import * as React from 'react';
import { useAppLocale } from '@/context/locale-context';
import { SauceItem, SauceIngredient, SauceBase, SAUCE_BASES, PRESET_SAUCES } from '@/types/sauce';
import { fetchSauces, saveSauce, deleteSauce } from '@/services/sauce-service';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { NumberInput } from '@/components/number-input';

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-[var(--color-text-main)]';

export default function SaucesPage() {
  const { t, locale } = useAppLocale();
  const [sauces, setSauces] = React.useState<SauceItem[]>(PRESET_SAUCES);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [baseFilter, setBaseFilter] = React.useState<'all' | SauceBase>('all');
  const [expandedId, setExpandedId] = React.useState<number | null>(null);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SauceItem | null>(null);
  const [formName, setFormName] = React.useState('');
  const [formDescription, setFormDescription] = React.useState('');
  const [formBase, setFormBase] = React.useState<SauceBase>('tomato');
  const [formPrep, setFormPrep] = React.useState(10);
  const [formCook, setFormCook] = React.useState(0);
  const [formYield, setFormYield] = React.useState('');
  const [formIngredients, setFormIngredients] = React.useState<SauceIngredient[]>([]);
  const [formSteps, setFormSteps] = React.useState('');

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setSauces(await fetchSauces(searchTerm, baseFilter, locale));
    setLoading(false);
  }, [searchTerm, baseFilter, locale]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const openModal = (sauce: SauceItem | null) => {
    setEditing(sauce);
    setFormName(sauce?.name ?? '');
    setFormDescription(sauce?.description ?? '');
    setFormBase(sauce?.base ?? 'tomato');
    setFormPrep(sauce?.prepTimeMinutes ?? 10);
    setFormCook(sauce?.cookTimeMinutes ?? 0);
    setFormYield(sauce?.yieldText ?? '');
    setFormIngredients(sauce && sauce.ingredients.length > 0 ? sauce.ingredients : [{ name: '', amount: '' }]);
    setFormSteps((sauce?.instructions ?? []).join('\n'));
    setModalOpen(true);
  };

  const updateIngredient = (idx: number, field: keyof SauceIngredient, val: string) => {
    setFormIngredients(prev => prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSauce(
      {
        id: editing ? editing.id : undefined,
        name: formName,
        description: formDescription,
        base: formBase,
        prepTimeMinutes: Number(formPrep),
        cookTimeMinutes: Number(formCook),
        yieldText: formYield || null,
        ingredients: formIngredients.filter(i => i.name.trim().length > 0),
        instructions: formSteps.split('\n').map(s => s.trim()).filter(s => s.length > 0),
      },
      locale
    );
    setModalOpen(false);
    loadData();
  };

  const handleDelete = async (id: number) => {
    if (confirm(t('common.confirmDelete'))) {
      await deleteSauce(id);
      loadData();
    }
  };

  const cookLabel = (minutes: number) => (minutes > 0 ? `${minutes} min` : t('sauces.raw'));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[var(--color-border)]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-[family-name:var(--font-outfit)] text-[var(--color-text-main)]">
            {t('sauces.title')}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">{t('sauces.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => openModal(null)}
          className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-primary-contrast)] font-semibold text-sm shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          + {t('sauces.add')}
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <input
          type="text"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder={t('sauces.search')}
          className="flex-1 max-w-md px-4 py-2 text-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-main)] focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)] placeholder:text-[var(--color-text-subtle)]"
        />
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {(['all', ...SAUCE_BASES] as const).map(id => (
            <button
              key={id}
              type="button"
              onClick={() => setBaseFilter(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                baseFilter === id
                  ? 'bg-[var(--color-primary)] text-white border-transparent'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-muted)] border-[var(--color-border)] hover:bg-[var(--color-surface-hover)]'
              }`}
            >
              {t(`sauces.base.${id}`)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--color-text-muted)]">{t('common.loading')}</div>
      ) : sauces.length === 0 ? (
        <div className="py-12 text-center rounded-xl border border-[var(--color-border)] p-8">
          <p className="text-sm font-semibold text-[var(--color-text-main)]">{t('sauces.empty')}</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">{t('sauces.emptyHint')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sauces.map(sauce => {
            const isExpanded = expandedId === sauce.id;
            return (
              <div
                key={sauce.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-xs"
              >
                <div
                  onClick={() => setExpandedId(isExpanded ? null : sauce.id)}
                  className="p-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-[var(--color-surface-subtle)] transition-colors"
                >
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-[var(--color-text-main)] font-[family-name:var(--font-outfit)]">
                      {sauce.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--color-text-muted)] mt-0.5">
                      <span>{t(`sauces.base.${sauce.base}`)}</span>
                      <span>•</span>
                      <span>{t('recipes.ingredientCount', { count: sauce.ingredients.length })}</span>
                      {sauce.yieldText && (
                        <>
                          <span>•</span>
                          <span>{sauce.yieldText}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-[var(--color-surface-subtle)] border border-[var(--color-border)] text-[var(--color-text-main)]">
                      {cookLabel(sauce.cookTimeMinutes)}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[var(--color-text-muted)]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[var(--color-text-muted)]" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-4 pt-1 border-t border-[var(--color-border)] bg-[var(--color-surface-subtle)] space-y-4 text-xs">
                    {sauce.description && (
                      <p className="text-[var(--color-text-muted)] leading-relaxed">{sauce.description}</p>
                    )}

                    <div className="grid grid-cols-3 gap-2 text-center">
                      {[
                        [t('recipes.prepTime'), `${sauce.prepTimeMinutes} min`],
                        [t('sauces.cookTime'), cookLabel(sauce.cookTimeMinutes)],
                        [t('sauces.yield'), sauce.yieldText || '-'],
                      ].map(([label, value]) => (
                        <div key={label} className="p-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)]">
                          <span className="text-[10px] text-[var(--color-text-muted)] block">{label}</span>
                          <strong className="text-sm text-[var(--color-text-main)]">{value}</strong>
                        </div>
                      ))}
                    </div>

                    <div className="p-3.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] space-y-2">
                      <span className="font-bold text-[var(--color-text-main)] block">
                        {t('sauces.ingredientsTitle', { count: sauce.ingredients.length })}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {sauce.ingredients.map((ing, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-border)]"
                          >
                            <span className="font-medium text-[var(--color-text-main)]">{ing.name}</span>
                            <span className="font-mono font-bold text-[var(--color-text-main)] whitespace-nowrap">{ing.amount}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {sauce.instructions.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] space-y-1.5">
                        <span className="font-bold text-[var(--color-text-main)] block">{t('recipes.stepsTitle')}</span>
                        <ol className="list-decimal list-inside space-y-1 text-[var(--color-text-muted)] leading-relaxed">
                          {sauce.instructions.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openModal(sauce)}
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] font-semibold cursor-pointer text-[var(--color-text-main)]"
                      >
                        {t('sauces.edit')}
                      </button>
                      {!sauce.isPreset && (
                        <button
                          type="button"
                          onClick={() => handleDelete(sauce.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer"
                        >
                          {t('common.delete')}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xl space-y-4 my-8">
            <h3 className="text-base font-bold font-[family-name:var(--font-outfit)] text-[var(--color-text-main)] pb-2 border-b border-[var(--color-border)]">
              {editing ? t('sauces.edit') : t('sauces.add')}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[var(--color-text-main)] mb-1">{t('recipes.form.name')} *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder={t('sauces.form.namePlaceholder')}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block font-semibold text-[var(--color-text-main)] mb-1">{t('sauces.form.base')}</label>
                  <select
                    value={formBase}
                    onChange={e => setFormBase(e.target.value as SauceBase)}
                    className={`${inputClass} cursor-pointer`}
                  >
                    {SAUCE_BASES.map(b => (
                      <option key={b} value={b}>
                        {t(`sauces.base.${b}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--color-text-main)] mb-1">{t('recipes.form.prepTime')}</label>
                  <NumberInput min={0} max={1440} value={formPrep} onChange={setFormPrep} className={`${inputClass} font-mono`} />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--color-text-main)] mb-1">{t('sauces.form.cookTime')}</label>
                  <NumberInput min={0} max={1440} value={formCook} onChange={setFormCook} className={`${inputClass} font-mono`} />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block font-semibold text-[var(--color-text-main)] mb-1">{t('sauces.yield')}</label>
                  <input
                    type="text"
                    value={formYield}
                    onChange={e => setFormYield(e.target.value)}
                    placeholder={t('sauces.form.yieldPlaceholder')}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--color-text-main)] mb-1">{t('recipes.form.description')}</label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder={t('sauces.form.descriptionPlaceholder')}
                  className={inputClass}
                />
              </div>

              <div className="space-y-2 pt-1 border-t border-[var(--color-border)]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--color-text-main)]">{t('recipes.ingredientsList')}</span>
                  <button
                    type="button"
                    onClick={() => setFormIngredients(prev => [...prev, { name: '', amount: '' }])}
                    className="text-xs text-[var(--color-primary)] hover:underline font-semibold cursor-pointer"
                  >
                    + {t('recipes.form.addItem')}
                  </button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {formIngredients.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder={t('recipes.form.itemName')}
                        value={item.name}
                        onChange={e => updateIngredient(idx, 'name', e.target.value)}
                        className="flex-2 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-[var(--color-text-main)]"
                      />
                      <input
                        type="text"
                        placeholder={t('recipes.form.itemAmount')}
                        value={item.amount}
                        onChange={e => updateIngredient(idx, 'amount', e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-[var(--color-text-main)]"
                      />
                      <button
                        type="button"
                        onClick={() => setFormIngredients(prev => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-zinc-400 hover:text-rose-500 cursor-pointer"
                        aria-label={t('common.delete')}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--color-text-main)] mb-1">{t('sauces.form.steps')}</label>
                <textarea rows={4} value={formSteps} onChange={e => setFormSteps(e.target.value)} className={inputClass} />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold cursor-pointer"
                >
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
