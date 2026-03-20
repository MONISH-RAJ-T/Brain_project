// src/services/authService.ts — login, register, get current user
import api from "@/lib/api";
import Cookies from "js-cookie";
import { User, LoginResponse } from "@/types";

export const authService = {
    async login(email: string, password: string): Promise<LoginResponse> {
        const { data } = await api.post<LoginResponse>("/auth/login", { email, password });
        Cookies.set("brain_token", data.access_token, { expires: 7 });
        return data;
    },

    async register(full_name: string, email: string, password: string): Promise<User> {
        const { data } = await api.post<User>("/auth/register", { full_name, email, password });
        return data;
    },

    async me(): Promise<User> {
        const { data } = await api.get<User>("/auth/me");
        return data;
    },

    logout() {
        Cookies.remove("brain_token");
        window.location.href = "/login";
    },
};
