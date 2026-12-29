import { SauceItem, PRESET_SAUCES } from '@/types/sauce';
import type { Locale } from '@/context/locale-context';
import { apiLocale, localizePreset } from '@/i18n/content';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001/api';
const STORAGE_KEY = 'bakeitbaby_custom_sauces';

const TRANSLATABLE_FIELDS: (keyof SauceItem)[] = ['name', 'description', 'yieldText', 'ingredients', 'instructions'];

function readCustom(): SauceItem[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

function writeCustom(list: SauceItem[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
}

export async function fetchSauces(search?: string, base?: string, locale?: Locale): Promise<SauceItem[]> {
  try {
    const url = new URL(`${API_BASE_URL}/sauces`);
    if (search) url.searchParams.set('search', search);
    if (base && base !== 'all') url.searchParams.set('base', base);
    const lang = apiLocale(locale);
    if (lang) url.searchParams.set('locale', lang);

    const res = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch {
    // API offline
  }

  // Client-side fallback
  const presets = PRESET_SAUCES.map(s => localizePreset(s, TRANSLATABLE_FIELDS, locale));
  let list = [...presets, ...readCustom()];

  if (search && search.trim() !== '') {
    const s = search.toLowerCase().trim();
    list = list.filter(
      item => item.name.toLowerCase().includes(s) || (item.description && item.description.toLowerCase().includes(s))
    );
  }

  if (base && base !== 'all') {
    list = list.filter(item => item.base === base);
  }

  return list;
}

export async function saveSauce(sauce: Partial<SauceItem>, locale?: Locale): Promise<SauceItem> {
  try {
    const isEdit = typeof sauce.id === 'number';
    const lang = apiLocale(locale);
    const query = lang ? `?locale=${lang}` : '';
    const url = isEdit ? `${API_BASE_URL}/sauces/${sauce.id}${query}` : `${API_BASE_URL}/sauces${query}`;

    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sauce),
    });

    if (res.ok) {
      const data = await res.json();
      return data.data;
    }
  } catch {
    // Fallback
  }

  const newItem: SauceItem = {
    id: sauce.id || Date.now(),
    name: sauce.name || 'Nová omáčka',
    description: sauce.description || '',
    base: sauce.base || 'tomato',
    prepTimeMinutes: sauce.prepTimeMinutes ?? 10,
    cookTimeMinutes: sauce.cookTimeMinutes ?? 0,
    yieldText: sauce.yieldText || null,
    ingredients: sauce.ingredients || [],
    instructions: sauce.instructions || [],
    isPreset: false,
  };

  const customList = readCustom();
  const existingIdx = customList.findIndex(s => s.id === newItem.id);
  if (existingIdx >= 0) {
    customList[existingIdx] = newItem;
  } else {
    customList.push(newItem);
  }
  writeCustom(customList);

  return newItem;
}

export async function deleteSauce(id: number): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/sauces/${id}`, { method: 'DELETE' });
  } catch {
    // ignore
  }

  writeCustom(readCustom().filter(s => s.id !== id));
}
