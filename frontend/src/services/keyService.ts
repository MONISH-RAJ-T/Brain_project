// src/services/keyService.ts — generate and manage API keys
import api from "@/lib/api";
import { APIKey } from "@/types";

export const keyService = {
    async myKeys(): Promise<APIKey[]> {
        const { data } = await api.get<APIKey[]>("/keys");
        return data;
    },

    async generate(model_id: number, name?: string, usage_limit?: number): Promise<APIKey> {
        const { data } = await api.post<APIKey>("/keys", { model_id, name, usage_limit });
        return data;
    },

    async revoke(key_id: number): Promise<void> {
        await api.delete(`/keys/${key_id}`);
    },
};
