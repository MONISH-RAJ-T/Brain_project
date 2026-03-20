// src/services/playgroundService.ts — Playground API calls
import api from "@/lib/api";

export const playgroundService = {
    /** Get all active models with running containers (playground-ready) */
    async getModels() {
        const { data } = await api.get("/playground/models");
        return data;
    },

    /** Send a chat message to an LLM model */
    async chat(modelId: number, messages: { role: string; content: string }[]) {
        const { data } = await api.post(`/playground/chat/${modelId}`, {
            messages,
            stream: false,
        });
        return data;
    },

    /** Upload audio file for transcription */
    async transcribe(modelId: number, file: File, language?: string) {
        const form = new FormData();
        form.append("file", file);
        if (language) form.append("language", language);
        const { data } = await api.post(`/playground/transcribe/${modelId}`, form, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return data;
    },

    /** Upload image + prompt for vision model */
    async vision(modelId: number, file: File, prompt: string) {
        const form = new FormData();
        form.append("file", file);
        form.append("prompt", prompt);
        const { data } = await api.post(`/playground/vision/${modelId}`, form, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return data;
    },
};
