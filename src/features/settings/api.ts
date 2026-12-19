import { api } from "@/lib/apiClient";

/** Same shape as the backend `Settings` (and the page's DEFAULTS). */
export interface ApiSettings {
  general: { name: string; supportEmail: string; currency: string; timezone: string; language: string; logoUrl?: string | null };
  commission: { defaultRate: number; platformFee: number; minPayout: number; payoutSchedule: string; taxRate: number };
  booking: { cancellationHours: number; autoCompleteDays: number; maxAdvanceDays: number; requireProviderAccept: boolean; allowReschedule: boolean };
  payments: { card: boolean; bkash: boolean; nagad: boolean; cash: boolean };
  cash: { maxOrderAmount: number; maxProviderDue: number; maxNoShows: number; noShowWindowDays: number };
  notifications: { orderEmail: boolean; orderSms: boolean; payoutEmail: boolean; disputeEmail: boolean; marketing: boolean; weeklyReport: boolean };
  security: { require2fa: boolean; sessionMinutes: number; minPasswordLength: number; requireSymbols: boolean; lockoutAttempts: number };
  maintenance: { enabled: boolean; message: string };
}
export type SettingsGroup = keyof ApiSettings;

export const settingsApi = {
  get: () => api.get<ApiSettings>("/admin/settings"),
  update: <G extends SettingsGroup>(group: G, value: Partial<ApiSettings[G]>) => api.patch<ApiSettings[G]>(`/admin/settings/${group}`, value),
  uploadLogo: (file: File) => api.upload<{ logoUrl: string }>("/admin/settings/logo", "logo", file),
  updateProfile: (data: { name: string }) => api.patch<{ name: string; email: string }>("/me", data),
  changePassword: (data: { currentPassword: string; newPassword: string }) => api.patch<null>("/me/password", data),
};
