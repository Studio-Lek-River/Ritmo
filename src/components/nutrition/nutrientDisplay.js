import { formatAmount } from '../../utils/format';
import { NUTRIENT_LABEL_KEYS, nutrientColorKey } from '../../utils/nutrition';
import { getColorHex } from '../../utils/colors';

// Gedeelde weergave-helpers voor de voedingsoverzichten (#168): label, waarde
// en kleur van één waarde (kcal/eiwit/koolhydraten/vet) op één plek, zodat
// kaart en Inzicht ze niet elk opnieuw samenstellen.

// `short` geeft de korte vorm voor smalle plekken (alleen koolhydraten heeft er één).
export function nutrientLabel(t, key, short = false) {
  if (short && key === 'carbs') return t('nutrition.overview.carbsShort');
  return t(NUTRIENT_LABEL_KEYS[key]);
}

// kcal in kcal, de macro's altijd in gram; afgerond pas hier.
export function formatNutrientValue(key, value) {
  return formatAmount(value, key === 'kcal' ? 'kcal' : 'g');
}

export function nutrientColor(mod, key) {
  return getColorHex(nutrientColorKey(mod, key));
}

// Of de regel "kcal zonder macro-info" getoond moet worden: alleen als er een
// macro zichtbaar is en het bedrag na afronden nog boven 0 uitkomt.
export function showsNoMacroInfo(visible, kcalWithoutMacros) {
  return visible.some((k) => k !== 'kcal') && Math.round(kcalWithoutMacros) > 0;
}
