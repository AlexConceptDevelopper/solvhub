import { apiFetch } from "./client";
import type { TipHelpfulResponse } from "../types/tipsVote";

export const toggleTipHelpful = async (idTip: number): Promise<TipHelpfulResponse> => {
  return await apiFetch<TipHelpfulResponse>(`/tips/${idTip}/vote`, {
    method: "POST",
  });
};

export const checkTipHelpful = async (idTip: number): Promise<boolean> => {
  return await apiFetch<boolean>(`/tips/${idTip}/vote/check`);
};