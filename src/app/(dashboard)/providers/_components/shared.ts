import type { Provider, UserStatus } from "@/data/adminData";

export type ProviderPatch = { status: UserStatus; plan: Provider["plan"]; verified: boolean };
export const PROVIDER_PATCH_KEY = "sh_provider_patches_v1";
export const applyProviderPatch = (p: Provider, patch?: Partial<ProviderPatch>): Provider => ({ ...p, ...patch });
