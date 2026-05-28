import React from 'react';
import { Settings2, Move, Sparkles, Trash2, Activity } from 'lucide-react';
import { Layer, Shape } from '../app/types';

interface RightSidebarProps {
    layers: Layer[];
    setLayers: React.Dispatch<React.SetStateAction<Layer[]>>;
    activeLayerId: number;
    selectedShapeData: Shape | null | undefined;
    autoStabilize: () => void;
    stabilizerRadius: number;
    setStabilizerRadius: (radius: number) => void;
    refreshRateLimit: number;
    setRefreshRateLimit: (limit: number) => void;
    fluidity: number;
    setFluidity: (fluidity: number) => void;
    realFPS: number;
    deleteNode: (id: number) => void;
    drawMode: string;
}

export function RightSidebar({
    layers, setLayers, activeLayerId, selectedShapeData, autoStabilize,
    stabilizerRadius, setStabilizerRadius, refreshRateLimit, setRefreshRateLimit,
    fluidity, setFluidity, realFPS, deleteNode, drawMode
}: RightSidebarProps) {
    return (
        <aside className="w-80 border-l border-gray-200 bg-white flex flex-col z-30 shadow-lg">
            <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
                <Settings2 size={14} className="text-gray-500" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Editor de Objeto</span>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {selectedShapeData ? (
                    <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
                        <div className="flex items-center gap-2 text-[10px] font-black uppercase text-blue-600 tracking-[0.2em] bg-blue-50 p-2 rounded-lg border border-blue-100">
                            <Move size={14} /> Transformação Ativa
                        </div>

                        <div className="space-y-5">
                            <div className="space-y-2">
                                <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase tracking-widest"><span>Cor</span></div>
                                <input type="color"
                                    value={selectedShapeData.color}
                                    onChange={(e) => setLayers(layers.map(l => ({ ...l, shapes: l.shapes.map(s => s.id === selectedShapeData.id ? { ...s, color: e.target.value } : s) })))}
                                    className="w-full h-10 rounded-xl bg-transparent border border-gray-300 p-0 cursor-pointer overflow-hidden transition-all hover:border-gray-400"
                                />
                            </div>

                            <div className="space-y-3 pt-2">
                                <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase tracking-widest"><span>Espessura</span><span>{selectedShapeData.thickness}px</span></div>
                                <input type="range" min="1" max="100" value={selectedShapeData.thickness}
                                    onChange={(e) => setLayers(layers.map(l => ({ ...l, shapes: l.shapes.map(s => s.id === selectedShapeData.id ? { ...s, thickness: Number(e.target.value) } : s) })))}
                                    className="w-full accent-blue-500 h-1"
                                />
                            </div>

                            <button onClick={() => setLayers(layers.map(l => ({ ...l, shapes: l.shapes.map(s => s.id === selectedShapeData.id ? { ...s, isAnimated: !s.isAnimated } : s) })))} className={`w-full py-3 rounded-xl border flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all ${selectedShapeData.isAnimated ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'}`}>
                                <Sparkles size={14} /> Motion Desenhado
                            </button>

                            <button onClick={() => setLayers(layers.map(l => ({ ...l, shapes: l.shapes.filter(s => s.id !== selectedShapeData.id) })))} className="w-full py-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-100 transition-all">
                                <Trash2 size={14} className="inline mr-2" /> Remover Objeto
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-8">
                        <button onClick={autoStabilize} className="w-full py-4 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3 hover:bg-emerald-100 transition-all shadow-sm active:scale-95">
                            <Sparkles size={16} /> Estabilizar Traços
                        </button>

                        <div className="space-y-4 pt-6 border-t border-gray-200">
                            <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase tracking-widest"><span>Estabilizador Real</span><span>{stabilizerRadius}px</span></div>
                            <input type="range" min="0" max="150" value={stabilizerRadius} onChange={(e) => setStabilizerRadius(Number(e.target.value))} className="w-full h-1 accent-emerald-500" />
                            <p className="text-[9px] text-gray-400 leading-relaxed italic border-l-2 border-gray-200 pl-3">Reduz tremores no desenho livre atrasando o traço para suavidade cinemática.</p>
                        </div>

                        <div className="space-y-4 pt-6 border-t border-gray-200">
                            <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase tracking-widest"><span>Playback FPS</span><span>{refreshRateLimit} HZ</span></div>
                            <div className="grid grid-cols-4 gap-2">
                                {[30, 60, 120, 180].map(hz => (
                                    <button key={hz} onClick={() => setRefreshRateLimit(hz)} className={`py-2 text-[10px] font-bold border rounded-lg transition-all ${refreshRateLimit === hz ? 'bg-gray-800 border-gray-700 text-white shadow-md' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}>{hz}</button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4 pt-6 border-t border-gray-200">
                            <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase tracking-widest"><span>Velocidade Master</span><span>{fluidity}x</span></div>
                            <div className="grid grid-cols-4 gap-2">
                                {[1, 2, 3, 5, 6, 8, 10, 12].map(v => (
                                    <button key={v} onClick={() => setFluidity(v)} className={`py-2 text-[10px] font-bold border rounded-lg transition-all ${fluidity === v ? 'bg-blue-600 border-blue-500 text-white shadow-md' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}>{v}x</button>
                                ))}
                            </div>
                        </div>

                        {drawMode === 'nodes' && (
                            <div className="space-y-4 pt-6 border-t border-gray-200">
                                <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase tracking-widest"><span>Pontos da Camada ({layers.find(l => l.id === activeLayerId)?.nodes.length || 0})</span></div>
                                <div className="max-h-40 overflow-y-auto space-y-1 border border-gray-200 rounded p-2 bg-gray-50">
                                    {layers.find(l => l.id === activeLayerId)?.nodes.map((node, idx) => (
                                        <div key={node.id} className="flex items-center justify-between p-2 bg-white border border-gray-100 hover:border-gray-200 rounded text-[9px] group shadow-sm transition-all">
                                            <span className="text-gray-600 font-medium">Ponto #{idx + 1}</span>
                                            <div className="flex gap-2 items-center">
                                                <span className="text-gray-400 text-[8px]">x:{Math.round(node.x)} y:{Math.round(node.y)}</span>
                                                <button onClick={() => deleteNode(node.id)} className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={10} /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </aside>
    );
}
