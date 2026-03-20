"use client";
import { useEffect, useState } from "react";
import { adminService } from "@/services/adminService";
import { Users, Cpu, DollarSign, Activity, Key, Server, TrendingUp } from "lucide-react";

function StatCard({ label, value, icon: Icon, color, sub }: any) {
    return (
        <div className="glass rounded-2xl p-6 border border-white/5 hover:border-zinc-700 transition-all duration-300">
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

export default function AdminOverviewPage() {
    const [stats, setStats] = useState<any>(null);
    const [revenue, setRevenue] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            adminService.getStats().then(setStats),
            adminService.getRevenue().then(setRevenue),
        ]).finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="glass rounded-2xl p-6 h-32 animate-pulse" />)}
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-1">
                    <span className="text-2xl">🧠</span>
                    <h1 className="text-2xl font-bold text-white">Admin Overview</h1>
                    <span className="text-xs bg-violet-900/60 text-violet-300 px-2 py-0.5 rounded-md border border-violet-700/40">
                        System Administrator
                    </span>
                </div>
                <p className="text-zinc-400 text-sm">Full system control — models, users, containers, and revenue.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
                <StatCard
                    label="Total Users"
                    value={stats?.total_users ?? 0}
                    icon={Users}
                    color="bg-blue-500/10 text-blue-400"
                    sub="Registered accounts"
                />
                <StatCard
                    label="Active Models"
                    value={stats?.active_models ?? 0}
                    icon={Cpu}
                    color="bg-violet-500/10 text-violet-400"
                    sub={`${stats?.total_models ?? 0} total in catalog`}
                />
                <StatCard
                    label="Running Containers"
                    value={stats?.running_containers ?? 0}
                    icon={Server}
                    color="bg-emerald-500/10 text-emerald-400"
                    sub="Live Docker containers"
                />
                <StatCard
                    label="Total API Keys"
                    value={stats?.total_api_keys ?? 0}
                    icon={Key}
                    color="bg-orange-500/10 text-orange-400"
                    sub="Across all users"
                />
                <StatCard
                    label="Total Revenue"
                    value={`$${(stats?.total_revenue_usd ?? 0).toFixed(4)}`}
                    icon={DollarSign}
                    color="bg-green-500/10 text-green-400"
                    sub="All time"
                />
                <StatCard
                    label="System Status"
                    value="Online"
                    icon={Activity}
                    color="bg-green-500/10 text-green-400"
                    sub="All services healthy"
                />
            </div>

            {/* Revenue Breakdown */}
            <div className="glass rounded-2xl p-6 border border-white/5">
                <div className="flex items-center gap-2 mb-5">
                    <TrendingUp size={18} className="text-violet-400" />
                    <h2 className="text-lg font-semibold text-white">Revenue by Model</h2>
                </div>
                {revenue.length === 0 ? (
                    <p className="text-zinc-500 text-sm text-center py-8">No revenue recorded yet.</p>
                ) : (
                    <div className="space-y-3">
                        {revenue.map((r) => {
                            const maxRev = Math.max(...revenue.map(x => x.revenue_usd), 1);
                            const pct = (r.revenue_usd / maxRev) * 100;
                            return (
                                <div key={r.model}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-zinc-300 font-medium">{r.model}</span>
                                        <span className="text-violet-400 font-mono">${r.revenue_usd.toFixed(4)}</span>
                                    </div>
                                    <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-violet-600 to-violet-400 rounded-full transition-all duration-700"
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
