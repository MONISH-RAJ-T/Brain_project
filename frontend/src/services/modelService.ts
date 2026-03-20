// src/services/modelService.ts — fetch AI models from backend
import api from "@/lib/api";
import { AIModel } from "@/types";

export const modelService = {
    async getAll(): Promise<AIModel[]> {
        const { data } = await api.get<AIModel[]>("/models");
        return data;
    },

    async getById(id: number): Promise<AIModel> {
        const { data } = await api.get<AIModel>(`/models/${id}`);
        return data;
    },

    async create(payload: Partial<AIModel>): Promise<AIModel> {
        const { data } = await api.post<AIModel>("/models", payload);
        return data;
    },

    async approve(id: number): Promise<AIModel> {
        const { data } = await api.post<AIModel>(`/models/${id}/approve`);
        return data;
    },

    async update(id: number, payload: Partial<AIModel>): Promise<AIModel> {
        const { data } = await api.patch<AIModel>(`/models/${id}`, payload);
        return data;
    },

    async delete(id: number): Promise<void> {
        await api.delete(`/models/${id}`);
    },
};
