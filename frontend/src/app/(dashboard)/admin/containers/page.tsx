"use client";
import { useEffect, useState } from "react";
import { adminService } from "@/services/adminService";
import { modelService } from "@/services/modelService";
import { Server, Play, Square, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

const statusColors: Record<string, string> = {
    running: "bg-emerald-900/40 text-emerald-400 border-emerald-800/40",
    stopped: "bg-zinc-800 text-zinc-500 border-zinc-700",
    starting: "bg-yellow-900/40 text-yellow-400 border-yellow-800/40",
    error: "bg-red-900/40 text-red-400 border-red-800/40",
};

export default function AdminContainersPage() {
    const [containers, setContainers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<number | null>(null);

    async function refresh() {
        setLoading(true);
        adminService.getAllContainers().then(setContainers).finally(() => setLoading(false));
    }

    useEffect(() => { refresh(); }, []);

    async function handleStart(modelId: number) {
        setActionLoading(modelId);
        try {
            await adminService.startContainer(modelId);
            toast.success("Container starting...");
            await refresh();
        } catch (err: any) {
            toast.error(err.response?.data?.detail ?? "Failed to start");
        } finally {
            setActionLoading(null);
        }
    }

    async function handleStop(modelId: number) {
        setActionLoading(modelId);
        try {
            await adminService.stopContainer(modelId);
            toast.success("Container stopped");
            await refresh();
        } catch (err: any) {
            toast.error(err.response?.data?.detail ?? "Failed to stop");
        } finally {
            setActionLoading(null);
        }
    }

    return (
        <div>
            <div className="mb-8 flex items-start justify-between">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Server size={22} className="text-violet-400" />
                        <h1 className="text-2xl font-bold text-white">Container Monitor</h1>
                    </div>
                    <p className="text-zinc-400 text-sm">View and control all running AI model containers.</p>
                </div>
                <button onClick={refresh} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition">
                    <RefreshCw size={14} />
                    Refresh
                </button>
            </div>

            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3].map(i => <div key={i} className="glass rounded-xl h-20 animate-pulse" />)}
                </div>
            ) : (
                <div className="glass rounded-2xl border border-white/5 overflow-hidden">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-zinc-800 text-zinc-500 uppercase text-xs tracking-wider">
                                <th className="px-6 py-4 text-left">Model</th>
                                <th className="px-6 py-4 text-left">Container ID</th>
                                <th className="px-6 py-4 text-left">Port</th>
                                <th className="px-6 py-4 text-left">Status</th>
                                <th className="px-6 py-4 text-left">Started</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/60">
                            {containers.map(c => (
                                <tr key={c.id} className="hover:bg-zinc-800/30 transition-colors">
                                    <td className="px-6 py-4 font-semibold text-white">{c.model_name}</td>
                                    <td className="px-6 py-4 text-zinc-500 font-mono text-xs">
                                        {c.container_id ? c.container_id.slice(0, 12) : "—"}
                                    </td>
                                    <td className="px-6 py-4 text-zinc-400 font-mono text-xs">
                                        {c.port ? `:${c.port}` : "—"}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${statusColors[c.status] ?? statusColors.stopped}`}>
                                            {c.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-zinc-500 text-xs">
                                        {c.started_at ? new Date(c.started_at).toLocaleString() : "—"}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2 justify-end">
                                            {c.status !== "running" ? (
                                                <button
                                                    disabled={actionLoading === c.model_id}
                                                    onClick={() => handleStart(c.model_id)}
                                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-900/30 text-emerald-400 hover:bg-emerald-900/50 transition disabled:opacity-40"
                                                >
                                                    <Play size={12} /> Start
                                                </button>
                                            ) : (
                                                <button
                                                    disabled={actionLoading === c.model_id}
                                                    onClick={() => handleStop(c.model_id)}
                                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-900/30 text-red-400 hover:bg-red-900/50 transition disabled:opacity-40"
                                                >
                                                    <Square size={12} /> Stop
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {containers.length === 0 && (
                        <p className="text-center text-zinc-500 py-12">No containers registered yet. Add and approve a model first.</p>
                    )}
                </div>
            )}
        </div>
    );
}
