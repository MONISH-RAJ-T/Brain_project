// src/services/usageService.ts — billing and usage data
import api from "@/lib/api";
import { UsageLog } from "@/types";

export const usageService = {
    async myUsage(): Promise<UsageLog[]> {
        const { data } = await api.get<UsageLog[]>("/usage/me");
        return data;
    },

    async myTotalCost(): Promise<{ user_id: number; total_cost_usd: number }> {
        const { data } = await api.get("/usage/me/cost");
        return data;
    },

    async usageByKey(key_id: number): Promise<UsageLog[]> {
        const { data } = await api.get<UsageLog[]>(`/usage/key/${key_id}`);
        return data;
    },
};
