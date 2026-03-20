// src/services/adminService.ts — Admin-only API calls
import api from "@/lib/api";

export const adminService = {
    async getStats() {
        const { data } = await api.get("/admin/stats");
        return data;
    },

    async getRevenue() {
        const { data } = await api.get("/admin/revenue");
        return data as { model: string; revenue_usd: number }[];
    },

    async getAllContainers() {
        const { data } = await api.get("/admin/containers");
        return data;
    },

    async getAllUsers() {
        const { data } = await api.get("/users/");
        return data;
    },

    async disableUser(userId: number) {
        const { data } = await api.post(`/admin/users/${userId}/disable`);
        return data;
    },

    async enableUser(userId: number) {
        const { data } = await api.post(`/admin/users/${userId}/enable`);
        return data;
    },

    async startContainer(modelId: number) {
        const { data } = await api.post(`/models/${modelId}/start`);
        return data;
    },

    async stopContainer(modelId: number) {
        const { data } = await api.post(`/models/${modelId}/stop`);
        return data;
    },

    async getAllUsage() {
        const { data } = await api.get("/usage/all");
        return data;
    },
};
