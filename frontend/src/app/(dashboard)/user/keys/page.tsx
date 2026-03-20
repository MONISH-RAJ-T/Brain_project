"use client";
import { useEffect, useState } from "react";
import { keyService } from "@/services/keyService";
import { modelService } from "@/services/modelService";
import { APIKey, AIModel } from "@/types";
import { Plus, Trash2, Copy } from "lucide-react";
import toast from "react-hot-toast";

export default function KeysPage() {
    const [keys, setKeys] = useState<APIKey[]>([]);
    const [models, setModels] = useState<AIModel[]>([]);
    const [selectedModel, setSelectedModel] = useState<number | null>(null);
    const [newKeyName, setNewKeyName] = useState("");
    const [generating, setGenerating] = useState(false);
    const [justCreatedKey, setJustCreatedKey] = useState<string | null>(null);

    useEffect(() => {
        keyService.myKeys().then(setKeys);
        modelService.getAll().then(setModels);
    }, []);

    async function handleGenerate() {
        if (!selectedModel) return toast.error("Select a model first");
        setGenerating(true);
        try {
            const created = await keyService.generate(selectedModel, newKeyName || undefined);
            setKeys((prev) => [created, ...prev]);
            if (created.raw_key) setJustCreatedKey(created.raw_key);
            toast.success("API key created!");
        } catch (e: any) {
            toast.error(e.response?.data?.detail ?? "Failed to create key");
        } finally {
            setGenerating(false);
        }
    }

    async function handleRevoke(id: number) {
        await keyService.revoke(id);
        setKeys((prev) => prev.filter((k) => k.id !== id));
        toast.success("Key revoked");
    }

    return (
        <div>
            <h1 className="text-2xl font-bold mb-1">API Keys</h1>
            <p className="text-zinc-400 mb-8">One key per model. Keys are shown once on creation.</p>

            {/* Generate section */}
            <div className="glass rounded-xl p-6 mb-8">
                <h2 className="text-lg font-semibold mb-4">Generate New Key</h2>
                <div className="flex flex-col sm:flex-row gap-3">
                    <select
                        value={selectedModel ?? ""}
                        onChange={(e) => setSelectedModel(Number(e.target.value))}
                        className="px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 flex-1 outline-none"
                    >
                        <option value="">Select model...</option>
                        {models.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                    </select>
                    <input
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                        placeholder="Key name (optional)"
                        className="px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 flex-1 outline-none"
                    />
                    <button
                        onClick={handleGenerate}
                        disabled={generating}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold transition disabled:opacity-60"
                    >
                        <Plus size={16} /> Generate
                    </button>
                </div>

                {/* Show raw key ONCE */}
                {justCreatedKey && (
                    <div className="mt-4 p-4 rounded-lg bg-green-900/30 border border-green-700">
                        <p className="text-green-300 text-sm mb-2 font-medium">⚠️ Copy this key — it will not be shown again!</p>
                        <div className="flex items-center gap-2">
                            <code className="text-green-200 text-xs break-all flex-1">{justCreatedKey}</code>
                            <button onClick={() => { navigator.clipboard.writeText(justCreatedKey); toast.success("Copied!"); }}>
                                <Copy size={16} className="text-green-300" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Key list */}
            <div className="space-y-3">
                {keys.map((k) => (
                    <div key={k.id} className="glass rounded-xl p-5 flex items-center gap-4">
                        <div className="flex-1">
                            <p className="font-mono text-sm text-violet-300">{k.key_prefix}</p>
                            <p className="text-xs text-zinc-400 mt-1">
                                {k.name ?? "Unnamed"} · Model #{k.model_id} · Used {k.usage_current} times
                            </p>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${k.is_active ? "bg-emerald-900 text-emerald-300" : "bg-red-900 text-red-300"}`}>
                            {k.is_active ? "Active" : "Revoked"}
                        </span>
                        <button onClick={() => handleRevoke(k.id)} className="p-2 rounded-lg hover:bg-red-900/40 text-zinc-400 hover:text-red-400 transition">
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
                {keys.length === 0 && <p className="text-zinc-500 text-center py-8">No API keys yet. Generate one above.</p>}
            </div>
        </div>
    );
}
