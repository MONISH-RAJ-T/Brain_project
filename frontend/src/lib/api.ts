// src/lib/api.ts — Axios base client that reads the API URL from env
import axios from "axios";
import Cookies from "js-cookie";

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request if present in cookies
api.interceptors.request.use((config) => {
    const token = Cookies.get("brain_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Redirect to login on 401
api.interceptors.response.use(
    (res) => res,
    (error) => {
        if (error.response?.status === 401 && typeof window !== "undefined") {
            Cookies.remove("brain_token");
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

export default api;
