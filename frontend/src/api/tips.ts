import { apiFetch } from "./client";
import type { Tip, TipCreate, TipUpdate } from "../types/tip";

export interface GetTipsParams {
  categoryId?: number;
  equipmentId?: number;
  q?: string;
  sortByHelpful?: boolean;
}

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "https://api.solvhub.fr/api";

function getAuthToken(): string | null {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("jwt")
  );
}

export const getAllPublishedTips = async (params: GetTipsParams = {}): Promise<Tip[]> => {
  const searchParams = new URLSearchParams();

  if (params.categoryId && params.categoryId !== 0) {
    searchParams.append("categoryId", params.categoryId.toString());
  }
  if (params.equipmentId && params.equipmentId !== 0) {
    searchParams.append("equipmentId", params.equipmentId.toString());
  }
  if (params.q && params.q.trim()) {
    searchParams.append("q", params.q.trim());
  }
  if (params.sortByHelpful !== undefined) {
    searchParams.append("sortByHelpful", params.sortByHelpful.toString());
  }

  const queryString = searchParams.toString();
  const endpoint = queryString ? `/tips?${queryString}` : "/tips";

  const data = await apiFetch<Tip[]>(endpoint);
  return data ?? [];
};

export const getTipById = async (idTip: number): Promise<Tip> => {
  return await apiFetch<Tip>(`/tips/${idTip}`);
};

export const getTipBySlug = async (slug: string): Promise<Tip> => {
  return await apiFetch<Tip>(`/tips/slug/${encodeURIComponent(slug)}`);
};

export const getTipsByUser = async (userId: number): Promise<Tip[]> => {
  const data = await apiFetch<Tip[]>(`/tips/user/${userId}`);
  return data ?? [];
};

export const createTip = async (payload: TipCreate): Promise<Tip> => {
  return await apiFetch<Tip>("/tips", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const updateTip = async (idTip: number, payload: TipUpdate): Promise<Tip> => {
  return await apiFetch<Tip>(`/tips/${idTip}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
};

export const markTipAsHelpful = async (idTip: number): Promise<Tip> => {
  return await apiFetch<Tip>(`/tips/${idTip}/helpful`, {
    method: "POST",
  });
};

export const deleteTip = async (idTip: number): Promise<void> => {
  await apiFetch(`/tips/${idTip}`, {
    method: "DELETE",
  });
};

export const uploadTipImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);

  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}/tips/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(errText || `Échec de l'envoi de l'image (HTTP ${response.status})`);
  }

  const data = (await response.json()) as { url?: string };
  if (!data.url) {
    throw new Error("URL d'image manquante dans la réponse du serveur.");
  }

  return data.url;
};