const FREQ_KEY = 'cmms-master-pm-frequencies-v2'
const AUTOGEN_KEY = 'cmms-master-pm-autogen-v1'

export interface MasterPmFrequency {
  name: string
  intervalDays: number
}

export const DEFAULT_PM_FREQUENCIES: MasterPmFrequency[] = [
  { name: 'Daily', intervalDays: 1 },
  { name: 'Weekly', intervalDays: 7 },
  { name: 'Monthly', intervalDays: 30 },
  { name: 'Quarterly', intervalDays: 90 },
  { name: 'Semi-Annual', intervalDays: 180 },
  { name: 'Annual', intervalDays: 365 },
]

export const DEFAULT_AUTO_GEN_PRESETS = [
  '1 Day',
  '3 Days',
  '1 Week',
  '2 Weeks',
  '1 Month',
]

export function loadMasterPmFrequencies(): MasterPmFrequency[] {
  try {
    const raw = localStorage.getItem(FREQ_KEY)
    const parsed = raw ? (JSON.parse(raw) as MasterPmFrequency[]) : null
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_PM_FREQUENCIES
  } catch {
    return DEFAULT_PM_FREQUENCIES
  }
}

export function saveMasterPmFrequencies(items: MasterPmFrequency[]): void {
  try {
    localStorage.setItem(FREQ_KEY, JSON.stringify(items))
  } catch {
    // ignore
  }
}

export function getFrequencyIntervalDays(name: string): number {
  const list = loadMasterPmFrequencies()
  const found = list.find((f) => f.name.toLowerCase() === name.toLowerCase())
  return found?.intervalDays ?? 30
}

export function loadMasterAutoGenPresets(): string[] {
  try {
    const raw = localStorage.getItem(AUTOGEN_KEY)
    const parsed = raw ? (JSON.parse(raw) as string[]) : null
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_AUTO_GEN_PRESETS
  } catch {
    return DEFAULT_AUTO_GEN_PRESETS
  }
}

export function saveMasterAutoGenPresets(items: string[]): void {
  try {
    localStorage.setItem(AUTOGEN_KEY, JSON.stringify(items))
  } catch {
    // ignore
  }
}
