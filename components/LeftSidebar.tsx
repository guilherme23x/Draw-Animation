import React from 'react';
import { Layers, Plus, Eye, EyeOff, Trash2, Minus, Image as ImageIcon, X, Download, FileJson } from 'lucide-react';
import { Layer } from '../app/types';

interface LeftSidebarProps {
    layers: Layer[];
    setLayers: React.Dispatch<React.SetStateAction<Layer[]>>;
    activeLayerId: number;
    setActiveLayerId: (id: number) => void;
    createLayer: () => void;
    bgImage: string | null;
    handleBgUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    clearBgImage: () => void;
    bgOpacity: number;
    setBgOpacity: (opacity: number) => void;
    exportJSON: () => void;
    importJSON: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function LeftSidebar({
    layers, setLayers, activeLayerId, setActiveLayerId, createLayer,
    bgImage, handleBgUpload, clearBgImage, bgOpacity, setBgOpacity,
    exportJSON, importJSON
}: LeftSidebarProps) {
    return (
        <aside className="w-80 border-r border-gray-200 bg-white flex flex-col z-30 shadow-lg">
            <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Layers size={14} className="text-blue-500" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Timeline</span>
                </div>
                <button onClick={createLayer} className="p-1.5 rounded border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors">
                    <Plus size={14} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {layers.map((layer) => (
                    <div key={layer.id} onClick={() => setActiveLayerId(layer.id)} className={`p-4 rounded-xl border transition-all cursor-pointer ${activeLayerId === layer.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-50 hover:border-gray-300'}`}>
                        <div className="flex items-center justify-between mb-4">
                            <input
                                type="text"
                                value={layer.name}
                                onChange={(e) => setLayers(layers.map(l => l.id === layer.id ? { ...l, name: e.target.value } : l))}
                                onClick={(e) => e.stopPropagation()}
                                className="bg-transparent text-xs font-bold truncate max-w-[120px] outline-none border-b border-transparent focus:border-blue-500 text-gray-900"
                            />
                            <div className="flex items-center gap-2">
                                <button className="text-gray-500 hover:text-gray-800" onClick={(e) => { e.stopPropagation(); setLayers(layers.map(l => l.id === layer.id ? { ...l, visible: !l.visible } : l)); }}>
                                    {layer.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); setLayers(layers.filter(l => l.id !== layer.id)); }}>
                                    <Trash2 size={12} className="text-gray-400 hover:text-red-500" />
                                </button>
                            </div>
                        </div>
                        {activeLayerId === layer.id && (
                            <div className="space-y-4 pt-4 border-t border-gray-200">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] uppercase font-bold text-gray-400 tracking-widest">Delay (ms)</label>
                                        <div className="flex items-center gap-1 h-8 bg-white rounded border border-gray-200 px-1">
                                            <button onClick={() => setLayers(layers.map(l => l.id === layer.id ? { ...l, delay: Math.max(0, l.delay - 100) } : l))} className="p-1 hover:bg-gray-100 rounded text-gray-500"><Minus size={10} /></button>
                                            <span className="flex-1 text-center text-xs font-mono text-gray-700">{layer.delay}</span>
                                            <button onClick={() => setLayers(layers.map(l => l.id === layer.id ? { ...l, delay: l.delay + 100 } : l))} className="p-1 hover:bg-gray-100 rounded text-gray-500"><Plus size={10} /></button>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] uppercase font-bold text-gray-400 tracking-widest">Cor do Traço</label>
                                        <input type="color" value={layer.color} onChange={(e) => setLayers(layers.map(l => l.id === layer.id ? { ...l, color: e.target.value } : l))} className="w-full h-8 rounded-full bg-transparent border border-gray-200 p-0 cursor-pointer overflow-hidden" />
                                    </div>
                                </div>
                                <div className="space-y-1 pt-2">
                                    <div className="flex justify-between text-[9px] uppercase font-bold text-gray-400 tracking-widest"><span>Espessura do Traço</span><span>{layer.thickness}px</span></div>
                                    <input type="range" min="1" max="50" value={layer.thickness} onChange={(e) => setLayers(layers.map(l => l.id === layer.id ? { ...l, thickness: Number(e.target.value) } : l))} className="w-full h-1 accent-blue-500" />
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div className="p-5 border-t border-gray-200 bg-gray-50 space-y-6">
                <div className="space-y-3">
                    <span className="text-[10px] font-bold uppercase text-gray-400 tracking-widest block">Imagem de Referência</span>
                    <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                            <label className="flex-1 flex items-center justify-center gap-2 py-2 border border-gray-300 bg-white rounded-lg text-[10px] font-bold text-gray-600 cursor-pointer transition-colors hover:bg-gray-100">
                                <ImageIcon size={14} /> Upload Esboço
                                <input type="file" className="hidden" onChange={handleBgUpload} accept="image/*" />
                            </label>
                            {bgImage && (
                                <button onClick={clearBgImage} className="p-2 border border-red-200 text-red-500 bg-white rounded-lg hover:bg-red-50 transition-colors"><X size={14} /></button>
                            )}
                        </div>
                        <div className="flex justify-between items-center text-[9px] text-gray-400 font-bold uppercase"><span>Opacidade</span><span>{Math.round(bgOpacity * 100)}%</span></div>
                        <input type="range" min="0" max="1" step="0.1" value={bgOpacity} onChange={(e) => setBgOpacity(Number(e.target.value))} className="w-full accent-blue-500" />
                    </div>
                </div>
                <div className="space-y-3 pt-4 border-t border-gray-200">
                    <span className="text-[10px] font-bold uppercase text-gray-400 tracking-widest block">Projeto</span>
                    <div className="flex gap-2">
                        <button onClick={exportJSON} className="flex-1 py-2 text-[10px] font-bold border border-gray-300 bg-white text-gray-600 rounded flex items-center justify-center gap-2 transition-all hover:bg-gray-100"><Download size={12} /> Salvar JSON</button>
                        <label className="flex-1 py-2 text-[10px] font-bold border border-gray-300 bg-white text-gray-600 rounded flex items-center justify-center gap-2 cursor-pointer transition-all hover:bg-gray-100"><FileJson size={12} /> Abrir JSON<input type="file" className="hidden" onChange={importJSON} accept=".json" /></label>
                    </div>
                </div>
            </div>
        </aside>
    );
}
