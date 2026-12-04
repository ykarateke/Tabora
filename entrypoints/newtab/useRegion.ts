import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { DEFAULT_REGION, resolveRegion, type Resolved } from '../../src/region';

// Bölge ayarı (Ayarlar > Bölge ve biçim) widget'lara bağlam olarak verilir.
const fallback = resolveRegion(DEFAULT_REGION, typeof navigator === 'undefined' ? 'tr-TR' : navigator.language);
export const RegionContext = createContext<Resolved>(fallback);
export const useRegion = () => useContext(RegionContext);
