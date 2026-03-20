// src/types/index.ts — all shared TypeScript types
export interface User {
    id: number;
    full_name: string;
    email: string;
    role: "user" | "admin";
    is_active: boolean;
    created_at: string;
}

export interface AIModel {
    id: number;
    name: string;
    description: string | null;
    docker_image: string;
    docker_tag: string;
    model_type: "llm" | "transcription" | "vision" | "embedding";
    hardware_type: "cpu" | "gpu";
    gpu_required: boolean;
    pricing_unit: "per_token" | "per_minute" | "per_request";
    pricing_rate: number;
    status: "pending" | "approved" | "active" | "disabled";
    created_at: string;
}

export interface APIKey {
    id: number;
    model_id: number;
    name: string | null;
    key_prefix: string;
    usage_limit: number | null;
    usage_current: number;
    is_active: boolean;
    created_at: string;
    last_used_at: string | null;
    raw_key?: string; // only present on creation response
}

export interface UsageLog {
    id: number;
    api_key_id: number;
    model_id: number;
    tokens_in: number;
    tokens_out: number;
    audio_seconds: number;
    request_count: number;
    cost_usd: number;
    latency_ms: number | null;
    status_code: number;
    timestamp: string;
}

export interface LoginResponse {
    access_token: string;
    token_type: string;
}
