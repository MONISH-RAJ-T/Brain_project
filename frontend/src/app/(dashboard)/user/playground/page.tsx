"use client";
import { useEffect, useRef, useState } from "react";
import { playgroundService } from "@/services/playgroundService";
import { AIModel } from "@/types";
import { Send, Upload, Mic, Eye, MessageSquare, Loader2, Bot, User, X, Volume2 } from "lucide-react";
import toast from "react-hot-toast";

// ─── Types ───────────────────────────────────────────────────
type Tab = "llm" | "transcription" | "vision";
interface Message { role: "user" | "assistant"; content: string; }

// ─── Helpers ─────────────────────────────────────────────────
const tabMeta: Record<Tab, { label: string; icon: any; types: string[] }> = {
    llm: { label: "Chat (LLM)", icon: MessageSquare, types: ["llm"] },
    transcription: { label: "Transcription", icon: Mic, types: ["transcription"] },
    vision: { label: "Vision", icon: Eye, types: ["vision"] },
};

function ModelSelector({ models, selected, onChange }: { models: AIModel[]; selected: number | null; onChange: (id: number) => void }) {
    if (models.length === 0) {
        return <p className="text-zinc-500 text-sm">No running models of this type. Ask admin to start one.</p>;
    }
    return (
        <select
            value={selected ?? ""}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none focus:border-violet-500 transition"
        >
            <option value="">Select a model...</option>
            {models.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
            ))}
        </select>
    );
}

// ─── LLM Chat Tab ────────────────────────────────────────────
function ChatTab({ models }: { models: AIModel[] }) {
    const [selectedModel, setSelectedModel] = useState<number | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const llmModels = models.filter(m => m.model_type === "llm");

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    async function handleSend() {
        if (!selectedModel) return toast.error("Select a model first");
        if (!input.trim()) return;

        const userMsg: Message = { role: "user", content: input.trim() };
        const next = [...messages, userMsg];
        setMessages(next);
        setInput("");
        setLoading(true);

        try {
            const res = await playgroundService.chat(selectedModel, next);
            const reply = res?.choices?.[0]?.message?.content ?? JSON.stringify(res, null, 2);
            setMessages(p => [...p, { role: "assistant", content: reply }]);
        } catch (err: any) {
            toast.error(err.response?.data?.detail ?? "Failed to get response");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex flex-col h-full">
            {/* Model picker + clear */}
            <div className="flex items-center gap-3 mb-4">
                <div className="flex-1">
                    <ModelSelector models={llmModels} selected={selectedModel} onChange={setSelectedModel} />
                </div>
                {messages.length > 0 && (
                    <button
                        onClick={() => setMessages([])}
                        className="flex items-center gap-1 px-3 py-2 text-xs text-zinc-400 hover:text-red-400 bg-zinc-900 border border-zinc-800 rounded-xl transition"
                    >
                        <X size={13} /> Clear
                    </button>
                )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1 min-h-[300px] max-h-[480px]">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center pt-16">
                        <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-4">
                            <MessageSquare size={24} className="text-violet-400" />
                        </div>
                        <p className="text-zinc-400 font-medium">Start a conversation</p>
                        <p className="text-zinc-600 text-sm mt-1">Select a model above and type a message</p>
                    </div>
                )}
                {messages.map((m, i) => (
                    <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                        <div className={`w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center ${m.role === "user"
                                ? "bg-violet-600/20 border border-violet-500/30"
                                : "bg-zinc-800 border border-zinc-700"
                            }`}>
                            {m.role === "user" ? <User size={14} className="text-violet-300" /> : <Bot size={14} className="text-zinc-300" />}
                        </div>
                        <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${m.role === "user"
                                ? "bg-violet-600/20 border border-violet-500/20 text-white"
                                : "bg-zinc-800/80 border border-zinc-700/50 text-zinc-200"
                            }`}>
                            {m.content}
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center bg-zinc-800 border border-zinc-700">
                            <Bot size={14} className="text-zinc-300" />
                        </div>
                        <div className="bg-zinc-800/80 border border-zinc-700/50 rounded-2xl px-4 py-3 flex items-center gap-2">
                            <Loader2 size={14} className="animate-spin text-violet-400" />
                            <span className="text-zinc-400 text-sm">Thinking...</span>
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="flex gap-2">
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                    placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
                    rows={2}
                    className="flex-1 px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none focus:border-violet-500 transition resize-none"
                />
                <button
                    onClick={handleSend}
                    disabled={loading || !input.trim() || !selectedModel}
                    className="px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 transition flex items-center"
                >
                    <Send size={18} />
                </button>
            </div>
        </div>
    );
}

// ─── Transcription Tab ───────────────────────────────────────
function TranscriptionTab({ models }: { models: AIModel[] }) {
    const [selectedModel, setSelectedModel] = useState<number | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [language, setLanguage] = useState("");
    const [result, setResult] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const transcriptionModels = models.filter(m => m.model_type === "transcription");

    async function handleTranscribe() {
        if (!selectedModel) return toast.error("Select a model");
        if (!file) return toast.error("Upload an audio file");
        setLoading(true);
        setResult(null);
        try {
            const res = await playgroundService.transcribe(selectedModel, file, language || undefined);
            setResult(res?.text ?? JSON.stringify(res, null, 2));
        } catch (err: any) {
            toast.error(err.response?.data?.detail ?? "Transcription failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="space-y-5">
            <ModelSelector models={transcriptionModels} selected={selectedModel} onChange={setSelectedModel} />

            {/* File Drop Zone */}
            <div
                onClick={() => inputRef.current?.click()}
                className="border-2 border-dashed border-zinc-700 hover:border-violet-500/60 rounded-2xl p-10 text-center cursor-pointer transition-colors group"
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept="audio/*,video/*"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                {file ? (
                    <div className="flex items-center justify-center gap-3">
                        <Volume2 size={22} className="text-violet-400" />
                        <div className="text-left">
                            <p className="text-white font-medium">{file.name}</p>
                            <p className="text-zinc-500 text-xs">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); setFile(null); }} className="ml-3 text-zinc-500 hover:text-red-400 transition">
                            <X size={16} />
                        </button>
                    </div>
                ) : (
                    <>
                        <Upload size={28} className="mx-auto text-zinc-600 group-hover:text-violet-400 transition mb-3" />
                        <p className="text-zinc-400 font-medium">Click to upload audio or video</p>
                        <p className="text-zinc-600 text-xs mt-1">MP3, WAV, MP4, M4A, OGG, WEBM</p>
                    </>
                )}
            </div>

            {/* Language (optional) */}
            <div className="flex gap-3 items-center">
                <input
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    placeholder="Language code (optional, e.g. en, hi, ta)"
                    className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none focus:border-violet-500 transition"
                />
                <button
                    onClick={handleTranscribe}
                    disabled={loading || !file || !selectedModel}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 font-semibold text-sm transition"
                >
                    {loading ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
                    {loading ? "Transcribing..." : "Transcribe"}
                </button>
            </div>

            {/* Result */}
            {result && (
                <div className="glass rounded-2xl p-5 border border-white/5">
                    <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-sm font-semibold text-emerald-400">Transcription Result</span>
                    </div>
                    <p className="text-zinc-200 leading-relaxed text-sm whitespace-pre-wrap">{result}</p>
                </div>
            )}
        </div>
    );
}

// ─── Vision Tab ──────────────────────────────────────────────
function VisionTab({ models }: { models: AIModel[] }) {
    const [selectedModel, setSelectedModel] = useState<number | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [prompt, setPrompt] = useState("Describe this image in detail.");
    const [result, setResult] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const visionModels = models.filter(m => m.model_type === "vision");

    function handleFileChange(f: File | null) {
        setFile(f);
        if (f) {
            const url = URL.createObjectURL(f);
            setPreview(url);
        } else {
            setPreview(null);
        }
    }

    async function handleAnalyze() {
        if (!selectedModel) return toast.error("Select a model");
        if (!file) return toast.error("Upload an image");
        setLoading(true);
        setResult(null);
        try {
            const res = await playgroundService.vision(selectedModel, file, prompt);
            const reply = res?.choices?.[0]?.message?.content ?? JSON.stringify(res, null, 2);
            setResult(reply);
        } catch (err: any) {
            toast.error(err.response?.data?.detail ?? "Vision analysis failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="space-y-5">
            <ModelSelector models={visionModels} selected={selectedModel} onChange={setSelectedModel} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Image Upload */}
                <div
                    onClick={() => inputRef.current?.click()}
                    className="border-2 border-dashed border-zinc-700 hover:border-violet-500/60 rounded-2xl overflow-hidden cursor-pointer transition-colors group min-h-[220px] flex items-center justify-center relative"
                >
                    <input
                        ref={inputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                    />
                    {preview ? (
                        <>
                            <img src={preview} alt="Preview" className="w-full h-full object-contain max-h-[300px]" />
                            <button
                                onClick={(e) => { e.stopPropagation(); handleFileChange(null); }}
                                className="absolute top-2 right-2 p-1.5 bg-zinc-900/80 rounded-lg text-zinc-400 hover:text-red-400 transition"
                            >
                                <X size={16} />
                            </button>
                        </>
                    ) : (
                        <div className="text-center p-8">
                            <Eye size={28} className="mx-auto text-zinc-600 group-hover:text-violet-400 transition mb-3" />
                            <p className="text-zinc-400 font-medium">Upload an image</p>
                            <p className="text-zinc-600 text-xs mt-1">PNG, JPG, WEBP, GIF</p>
                        </div>
                    )}
                </div>

                {/* Prompt + Result */}
                <div className="flex flex-col gap-3">
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="What do you want to know about this image?"
                        rows={4}
                        className="flex-1 px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none focus:border-violet-500 transition resize-none"
                    />
                    <button
                        onClick={handleAnalyze}
                        disabled={loading || !file || !selectedModel}
                        className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 font-semibold text-sm transition"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Eye size={16} />}
                        {loading ? "Analyzing..." : "Analyze Image"}
                    </button>

                    {result && (
                        <div className="glass rounded-xl p-4 border border-white/5 flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
                                <span className="text-xs font-semibold text-violet-400">Analysis</span>
                            </div>
                            <p className="text-zinc-200 text-sm leading-relaxed whitespace-pre-wrap">{result}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── Main Playground Page ─────────────────────────────────────
export default function PlaygroundPage() {
    const [models, setModels] = useState<AIModel[]>([]);
    const [activeTab, setActiveTab] = useState<Tab>("llm");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        playgroundService.getModels()
            .then(setModels)
            .catch(() => toast.error("Failed to load models"))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="min-h-full">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                    <span className="text-2xl">🧪</span> Playground
                </h1>
                <p className="text-zinc-400 text-sm mt-1">
                    Test AI models interactively — no code needed. Select a model and start experimenting.
                </p>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 mb-6 bg-zinc-900/60 border border-zinc-800 rounded-2xl p-1 w-fit">
                {(Object.keys(tabMeta) as Tab[]).map((tab) => {
                    const { label, icon: Icon } = tabMeta[tab];
                    const active = activeTab === tab;
                    return (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${active
                                    ? "bg-violet-600 text-white shadow-lg shadow-violet-500/20"
                                    : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                                }`}
                        >
                            <Icon size={16} />
                            {label}
                        </button>
                    );
                })}
            </div>

            {/* Status banner */}
            {!loading && models.length === 0 && (
                <div className="mb-6 flex items-center gap-3 px-5 py-4 rounded-2xl bg-yellow-900/20 border border-yellow-800/40">
                    <div className="w-2 h-2 rounded-full bg-yellow-400" />
                    <p className="text-yellow-300 text-sm">
                        No models are currently running. Ask your admin to approve and start a model.
                    </p>
                </div>
            )}

            {/* Tab Content */}
            <div className="glass rounded-2xl border border-white/5 p-6">
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 size={28} className="animate-spin text-violet-400" />
                    </div>
                ) : (
                    <>
                        {activeTab === "llm" && <ChatTab models={models} />}
                        {activeTab === "transcription" && <TranscriptionTab models={models} />}
                        {activeTab === "vision" && <VisionTab models={models} />}
                    </>
                )}
            </div>
        </div>
    );
}
