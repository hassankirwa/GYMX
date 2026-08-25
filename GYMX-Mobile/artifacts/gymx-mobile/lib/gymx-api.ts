import AsyncStorage from "@react-native-async-storage/async-storage";

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";
const ACCESS_KEY = "@gymx/access-token";
const REFRESH_KEY = "@gymx/refresh-token";

type AuthResult = { accessToken: string; refreshToken: string; user: { email: string; name: string } };

export async function gymxRequest<T>(path: string, options?: RequestInit, retry = true): Promise<T> {
  const token = await AsyncStorage.getItem(ACCESS_KEY);
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
  });
  if (response.status === 401 && retry && !path.startsWith("/auth/")) {
    const refreshed = await refreshGymxSession();
    if (refreshed) return gymxRequest<T>(path, options, false);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(data.message ?? data.error ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

export async function saveGymxTokens(accessToken?: string, refreshToken?: string) {
  if (accessToken) await AsyncStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) await AsyncStorage.setItem(REFRESH_KEY, refreshToken);
}

export async function clearGymxTokens() {
  await AsyncStorage.multiRemove([ACCESS_KEY, REFRESH_KEY]);
}

async function refreshGymxSession() {
  const refreshToken = await AsyncStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return false;
  try {
    const result = await gymxRequest<AuthResult>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    }, false);
    await saveGymxTokens(result.accessToken, result.refreshToken);
    return true;
  } catch {
    await clearGymxTokens();
    return false;
  }
}

export async function memberLogin(email: string, password: string) {
  const result = await gymxRequest<AuthResult>("/auth/member/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }, false);
  await saveGymxTokens(result.accessToken, result.refreshToken);
  return result;
}

export async function memberRegister(firstName: string, lastName: string, email: string, password: string) {
  const result = await gymxRequest<AuthResult>("/auth/member/register", {
    method: "POST",
    body: JSON.stringify({ firstName, lastName, email, password }),
  }, false);
  await saveGymxTokens(result.accessToken, result.refreshToken);
  return result;
}

export function getMemberState() {
  return gymxRequest<{
    syncedAt: string;
    availability: { classId: string; clubId: string; availableSpots: number }[];
    bookings: { id: string; classId: string; bookedAt: string }[];
    memberships: { id: string; clubId: string; planId: string; tier: string; status: string; purchasedAt: string; nextBilling: string }[];
    payments: { id: string; title: string; clubName: string; amount: string; status: string; createdAt: string; kind: string }[];
  }>("/member/state");
}

export function createMemberBooking(classId: string, payment?: { title?: string; clubName?: string; amount?: string }) {
  return gymxRequest("/member/bookings", { method: "POST", body: JSON.stringify({ classId, paymentTitle: payment?.title, clubName: payment?.clubName, amount: payment?.amount }) });
}

export function cancelMemberBooking(bookingId: string) {
  return gymxRequest(`/member/bookings/${bookingId}`, { method: "DELETE" });
}

export function createMemberMembership(body: { clubId: string; planId: string; tier: string; amount: string; clubName: string; planName: string }) {
  return gymxRequest("/member/memberships", { method: "POST", body: JSON.stringify(body) });
}

export function fetchCatalogFacilities() {
  return gymxRequest<{ id: string; slug: string; name: string; location: string; city?: string; occupancy?: number; capacity?: number }[]>("/catalog/facilities");
}

export function fetchCatalogTrainers() {
  return gymxRequest<{ id: string; name: string; specialty: string; bio: string | null; rating?: string }[]>("/catalog/trainers");
}

export function fetchCatalogSchedule(slug: string) {
  return gymxRequest<{
    facility: { id: string; name: string; city: string; occupancy: number };
    classes: { id: string; title: string; category: string; classType: string; price: string; addonPrice?: string | null; guestPrice?: string | null; coach: string; spots: number; clubId: string }[];
  }>(`/catalog/facilities/${slug}/schedule`);
}
