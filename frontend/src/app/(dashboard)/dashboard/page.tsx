"use client";
import { useEffect, useState } from "react";
import { modelService } from "@/services/modelService";
import { keyService } from "@/services/keyService";
import { usageService } from "@/services/usageService";
import { AIModel, APIKey } from "@/types";
import { Cpu, Key, DollarSign, Activity, Zap, Shield } from "lucide-react";

function StatCard({ label, value, icon: Icon, color, sub }: any) {
    return (
        <div className="glass rounded-2xl p-6 hover:border-zinc-700 border border-transparent transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
                <p className="text-zinc-400 text-sm font-medium">{label}</p>
                <div className={`p-2 rounded-lg ${color}`}>
                    <Icon size={18} />
                </div>
            </div>
            <p className="text-3xl font-bold text-white">{value}</p>
            {sub && <p className="text-xs text-zinc-500 mt-1">{sub}</p>}
        </div>
    );
}

function ModelCard({ model }: { model: AIModel }) {
    const typeColors: Record<string, string> = {
        llm: "bg-violet-900/50 text-violet-300 border-violet-800/50",
        transcription: "bg-blue-900/50 text-blue-300 border-blue-800/50",
        vision: "bg-pink-900/50 text-pink-300 border-pink-800/50",
        embedding: "bg-emerald-900/50 text-emerald-300 border-emerald-800/50",
    };
    const typeColor = typeColors[model.model_type] || "bg-zinc-800 text-zinc-300 border-zinc-700";

    return (
        <div className="glass rounded-2xl p-5 hover:border-violet-500/40 border border-white/5 transition-all duration-300 group">
            <div className="flex items-start justify-between mb-3">
                <div>
                    <h3 className="font-semibold text-white group-hover:text-violet-200 transition-colors">{model.name}</h3>
                    <p className="text-zinc-500 text-xs mt-0.5 font-mono">{model.docker_image}</p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-lg border font-medium ${typeColor}`}>
                    {model.model_type}
                </span>
            </div>
            <p className="text-zinc-400 text-sm mb-4 line-clamp-2">{model.description ?? "No description provided."}</p>
            <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
                <span className={`flex items-center gap-1.5 text-xs ${model.hardware_type === "gpu" ? "text-orange-400" : "text-blue-400"}`}>
                    <Zap size={12} />
                    {model.hardware_type.toUpperCase()}
                </span>
                <span className="text-xs font-mono font-semibold text-violet-400">
                    ${model.pricing_rate} / {model.pricing_unit.replace("per_", "")}
                </span>
            </div>
        </div>
    );
}

export default function DashboardPage() {
    const [models, setModels] = useState<AIModel[]>([]);
    const [keys, setKeys] = useState<APIKey[]>([]);
    const [totalCost, setTotalCost] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            modelService.getAll().then(setModels),
            keyService.myKeys().then(setKeys),
            usageService.myTotalCost().then((d) => setTotalCost(d.total_cost_usd)),
        ]).finally(() => setLoading(false));
    }, []);

    return (
        <div className="min-h-full">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                <p className="text-zinc-400 text-sm mt-1">Your AI gateway at a glance. Deploy, manage, and monitor.</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                <StatCard label="Active Models" value={models.length} icon={Cpu} color="bg-violet-500/10 text-violet-400" sub="Available to use" />
                <StatCard label="API Keys" value={keys.length} icon={Key} color="bg-blue-500/10 text-blue-400" sub="Across all models" />
                <StatCard label="Total Spend" value={`$${totalCost.toFixed(4)}`} icon={DollarSign} color="bg-emerald-500/10 text-emerald-400" sub="All time" />
                <StatCard label="System Status" value="Online" icon={Activity} color="bg-green-500/10 text-green-400" sub="All services healthy" />
            </div>

            {/* Models catalog */}
            <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-semibold text-white">Available Models</h2>
                <span className="text-xs text-zinc-500 bg-zinc-800 px-3 py-1 rounded-full">{models.length} active</span>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="glass rounded-2xl p-5 h-36 animate-pulse" />
                    ))}
                </div>
            ) : models.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {models.map((m) => <ModelCard key={m.id} model={m} />)}
                </div>
            ) : (
                <div className="glass rounded-2xl p-16 text-center">
                    <Shield size={40} className="mx-auto text-zinc-700 mb-4" />
                    <p className="text-zinc-400 font-medium">No models available yet</p>
                    <p className="text-zinc-600 text-sm mt-1">Ask your admin to add and approve a model.</p>
                </div>
            )}
        </div>
    );
}
