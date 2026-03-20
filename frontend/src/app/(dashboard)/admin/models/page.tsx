"use client";
import { useEffect, useState } from "react";
import { modelService } from "@/services/modelService";
import { adminService } from "@/services/adminService";
import { AIModel } from "@/types";
import { CheckCircle, XCircle, Plus, Trash2, Play, Square } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminModelsPage() {
    const [models, setModels] = useState<AIModel[]>([]);
    const [form, setForm] = useState({ name: "", docker_image: "", model_type: "llm", hardware_type: "cpu", pricing_unit: "per_token", pricing_rate: 0.002, description: "" });

    useEffect(() => { modelService.getAll().then(setModels); }, []);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        try {
            const m = await modelService.create(form);
            setModels((p) => [...p, m]);
            toast.success("Model registered (pending approval)");
        } catch (err: any) {
            toast.error(err.response?.data?.detail ?? "Failed");
        }
    }

    async function handleApprove(id: number) {
        const m = await modelService.approve(id);
        setModels((p) => p.map((x) => (x.id === id ? m : x)));
        toast.success("Model approved and active!");
    }

    async function handleStart(id: number) {
        try {
            await adminService.startContainer(id);
            toast.success("Container starting — pulling image...");
        } catch (err: any) {
            toast.error(err.response?.data?.detail ?? "Failed to start");
        }
    }

    async function handleStop(id: number) {
        try {
            await adminService.stopContainer(id);
            toast.success("Container stopped");
        } catch (err: any) {
            toast.error(err.response?.data?.detail ?? "Failed to stop");
        }
    }

    async function handleDelete(id: number) {
        await modelService.delete(id);
        setModels((p) => p.filter((x) => x.id !== id));
        toast.success("Model deleted");
    }

    return (
        <div>
            <h1 className="text-2xl font-bold mb-1">Manage Models</h1>
            <p className="text-zinc-400 mb-8">Register, approve, and disable AI models.</p>

            {/* Add Model Form */}
            <div className="glass rounded-xl p-6 mb-8">
                <h2 className="text-lg font-semibold mb-4">Register New Model</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                        { label: "Model Name", key: "name", type: "text", placeholder: "Whisper-Large-V3" },
                        { label: "Docker Image", key: "docker_image", type: "text", placeholder: "openai/whisper:latest" },
                        { label: "Description", key: "description", type: "text", placeholder: "Speech to text model" },
                        { label: "Pricing Rate (USD)", key: "pricing_rate", type: "number", placeholder: "0.05" },
                    ].map(({ label, key, type, placeholder }) => (
                        <div key={key}>
                            <label className="block text-sm text-zinc-400 mb-1">{label}</label>
                            <input
                                type={type}
                                step="any"
                                required={key !== "description"}
                                placeholder={placeholder}
                                value={(form as any)[key]}
                                onChange={(e) => setForm((p) => ({ ...p, [key]: type === "number" ? parseFloat(e.target.value) : e.target.value }))}
                                className="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 outline-none focus:border-violet-500 transition"
                            />
                        </div>
                    ))}
                    {[
                        { label: "Model Type", key: "model_type", options: ["llm", "transcription", "vision", "embedding"] },
                        { label: "Hardware", key: "hardware_type", options: ["cpu", "gpu"] },
                        { label: "Pricing Unit", key: "pricing_unit", options: ["per_token", "per_minute", "per_request"] },
                    ].map(({ label, key, options }) => (
                        <div key={key}>
                            <label className="block text-sm text-zinc-400 mb-1">{label}</label>
                            <select
                                value={(form as any)[key]}
                                onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                                className="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 outline-none"
                            >
                                {options.map((o) => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                    ))}
                    <div className="md:col-span-2">
                        <button type="submit" className="flex items-center gap-2 px-6 py-2.5 bg-violet-600 hover:bg-violet-500 rounded-lg font-semibold transition">
                            <Plus size={16} /> Register Model
                        </button>
                    </div>
                </form>
            </div>

            {/* Model list */}
            <div className="space-y-3">
                {models.map((m) => (
                    <div key={m.id} className="glass rounded-xl p-5 flex items-center gap-4">
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold">{m.name}</span>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">{m.model_type}</span>
                                <span className={`text-xs px-2 py-0.5 rounded-full ${m.hardware_type === "gpu" ? "bg-orange-900 text-orange-300" : "bg-blue-900 text-blue-300"}`}>
                                    {m.hardware_type}
                                </span>
                            </div>
                            <p className="text-xs text-zinc-500 font-mono">{m.docker_image} · ${m.pricing_rate}/{m.pricing_unit.replace("per_", "")}</p>
                        </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${m.status === "active" ? "bg-emerald-900 text-emerald-300" :
                            m.status === "pending" ? "bg-yellow-900 text-yellow-300" :
                                "bg-red-900 text-red-300"
                            }`}>{m.status}</span>
                        {m.status === "pending" && (
                            <button onClick={() => handleApprove(m.id)} className="p-2 rounded-lg hover:bg-emerald-900/40 text-zinc-400 hover:text-emerald-400 transition" title="Approve">
                                <CheckCircle size={18} />
                            </button>
                        )}
                        {m.status === "active" && (
                            <>
                                <button onClick={() => handleStart(m.id)} className="p-2 rounded-lg hover:bg-blue-900/40 text-zinc-400 hover:text-blue-400 transition" title="Start Container">
                                    <Play size={18} />
                                </button>
                                <button onClick={() => handleStop(m.id)} className="p-2 rounded-lg hover:bg-orange-900/40 text-zinc-400 hover:text-orange-400 transition" title="Stop Container">
                                    <Square size={18} />
                                </button>
                            </>
                        )}
                        <button onClick={() => handleDelete(m.id)} className="p-2 rounded-lg hover:bg-red-900/40 text-zinc-400 hover:text-red-400 transition" title="Delete">
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
