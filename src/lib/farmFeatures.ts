import type { FarmProfile } from './types';

export function isMilkProductionEnabled(farm: FarmProfile | null): boolean {
  if (!farm) return false;
  if (farm.milkProductionEnabled !== undefined) return farm.milkProductionEnabled;
  return farm.farmType ? farm.farmType === 'dairy' : true;
}
