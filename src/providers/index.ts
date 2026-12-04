import { ITicketProvider } from './types';
import { DistrictProvider } from './district';
import { PvrInoxProvider } from './pvr-inox';
import { CinepolisProvider } from './cinepolis';
import { SupportedPlatform } from '@/types';

export * from './types';
export { DistrictProvider } from './district';
export { PvrInoxProvider } from './pvr-inox';
export { CinepolisProvider } from './cinepolis';

// Provider Singletons — District is primary base
export const districtProvider = new DistrictProvider();
export const pvrInoxProvider = new PvrInoxProvider();
export const cinepolisProvider = new CinepolisProvider();

const providerRegistry: Record<string, ITicketProvider> = {
  District: districtProvider,
  'PVR INOX': pvrInoxProvider,
  Cinepolis: cinepolisProvider,
};

export function getProvider(platform: SupportedPlatform | string): ITicketProvider {
  const provider = providerRegistry[platform] || districtProvider;
  return provider;
}

export function getAllProviders(): ITicketProvider[] {
  return [districtProvider, pvrInoxProvider, cinepolisProvider];
}

export const baseProvider = districtProvider;
