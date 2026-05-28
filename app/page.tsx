"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Play, Pause, MousePointer2, Eraser, Pencil, Spline,
  Square, Circle, Triangle, Video, Maximize, ChevronDown, Clock, Undo2, Redo2, Sun, Moon
} from 'lucide-react';
import { Layer, NodePoint, Shape, DrawMode, ShapeType, Resolution, RESOLUTIONS } from './types';
import { LeftSidebar } from '../components/LeftSidebar';
import { RightSidebar } from '../components/RightSidebar';

export default function App() {
  const initialLayers: Layer[] = [{ id: 1, name: 'Camada 1', visible: true, nodes: [], shapes: [], color: '#3b82f6', thickness: 4, delay: 0 }];
  const [layers, setLayers] = useState<Layer[]>(initialLayers);
  const [history, setHistory] = useState<Layer[][]>([initialLayers]);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [activeLayerId, setActiveLayerId] = useState<number>(1);
  const [resolution, setResolution] = useState<Resolution>('1080p');
  const [drawMode, setDrawMode] = useState<DrawMode>('freehand');
  const [selectedShapeType, setSelectedShapeType] = useState<ShapeType>('square');
  const [ignoreDelay, setIgnoreDelay] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showJsonExportModal, setShowJsonExportModal] = useState(false);
  const [exportFileName, setExportFileName] = useState('');
  const [canvasTheme, setCanvasTheme] = useState<'dark' | 'light'>('dark');

  const [selectionBox, setSelectionBox] = useState<{ x: number, y: number, w: number, h: number } | null>(null);
  const [selectedNodeIds, setSelectedNodeIds] = useState<number[]>([]);
  const [activeTransformHandle, setActiveTransformHandle] = useState<'tl' | 'tr' | 'bl' | 'br' | null>(null);

  const [draggingNodeId, setDraggingNodeId] = useState<number | null>(null);
  const [editingControlPoint, setEditingControlPoint] = useState<'cx' | 'cy' | null>(null);

  const [bgImage, setBgImage] = useState<string | null>(null);
  const [bgOpacity, setBgOpacity] = useState<number>(0.3);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const [selectedElement, setSelectedElement] = useState<{ layerId: number, type: 'node' | 'shape', id: number } | null>(null);
  const [isDrawingFreehand, setIsDrawingFreehand] = useState(false);
  const [isDrawingShape, setIsDrawingShape] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isAreaSelecting, setIsAreaSelecting] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackTime, setPlaybackTime] = useState<number>(0);
  const [fluidity, setFluidity] = useState<number>(1);
  const [refreshRateLimit, setRefreshRateLimit] = useState<number>(60);
  const [realFPS, setRealFPS] = useState<number>(0);

  const [stabilizerRadius, setStabilizerRadius] = useState<number>(30);
  const [virtualMouse, setVirtualMouse] = useState({ x: 0, y: 0 });
  const [physicalMouse, setPhysicalMouse] = useState({ x: 0, y: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const startTimeRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const isExportingRef = useRef<boolean>(false);

  const saveHistory = (newLayers: Layer[]) => {
    const newHistory = history.slice(0, currentStep + 1);
    newHistory.push(newLayers);
    setHistory(newHistory);
    setCurrentStep(newHistory.length - 1);
  };

  const undo = () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1;
      setLayers(history[prevStep]);
      setCurrentStep(prevStep);
    }
  };

  const redo = () => {
    if (currentStep < history.length - 1) {
      const nextStep = currentStep + 1;
      setLayers(history[nextStep]);
      setCurrentStep(nextStep);
    }
  };

  useEffect(() => {
    let lastTime = performance.now();
    let frames = 0;
    const check = (time: number) => {
      frames++;
      if (time - lastTime >= 1000) {
        setRealFPS(frames);
        frames = 0;
        lastTime = time;
      }
      requestAnimationFrame(check);
    };
    const animId = requestAnimationFrame(check);
    return () => cancelAnimationFrame(animId);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === 'a') {
          e.preventDefault();
          const activeLayer = layers.find(l => l.id === activeLayerId);
          if (activeLayer) {
            setSelectedNodeIds(activeLayer.nodes.map(n => n.id));
          }
        } else if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) {
            redo();
          } else {
            undo();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [layers, activeLayerId, undo, redo]);

  const getCanvasCoords = (e: React.MouseEvent | MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = RESOLUTIONS[resolution].w / rect.width;
    const scaleY = RESOLUTIONS[resolution].h / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const drawShapePath = (ctx: CanvasRenderingContext2D, shape: Shape, progress: number = 1) => {
    const { x, y, width, height, type } = shape;
    if (progress <= 0) return;

    if (type === 'circle') {
      const radiusX = Math.abs(width / 2);
      const radiusY = Math.abs(height / 2);
      const centerX = x + width / 2;
      const centerY = y + height / 2;
      ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2 * progress);
    } else if (type === 'square') {
      const p = progress * 4;
      ctx.moveTo(x, y);
      if (p > 0) ctx.lineTo(x + Math.min(1, p) * width, y);
      if (p > 1) ctx.lineTo(x + width, y + Math.min(1, p - 1) * height);
      if (p > 2) ctx.lineTo(x + width - Math.min(1, p - 2) * width, y + height);
      if (p > 3) ctx.lineTo(x, y + height - Math.min(1, p - 3) * height);
    } else if (type === 'triangle') {
      const p = progress * 3;
      const top = { x: x + width / 2, y: y };
      const right = { x: x + width, y: y + height };
      const left = { x: x, y: y + height };
      ctx.moveTo(top.x, top.y);
      if (p > 0) ctx.lineTo(top.x + (right.x - top.x) * Math.min(1, p), top.y + (right.y - top.y) * Math.min(1, p));
      if (p > 1) ctx.lineTo(right.x + (left.x - right.x) * Math.min(1, p - 1), right.y + (left.y - right.y) * Math.min(1, p - 1));
      if (p > 2) ctx.lineTo(left.x + (top.x - left.x) * Math.min(1, p - 2), left.y + (top.y - left.y) * Math.min(1, p - 2));
    }
  };

  const drawScene = useCallback((time: number = 0, isPreview: boolean = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (bgImgRef.current && bgImage && !isExportingRef.current) {
      ctx.globalAlpha = bgOpacity;
      const img = bgImgRef.current;
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      const x = (canvas.width / 2) - (img.width / 2) * scale;
      const y = (canvas.height / 2) - (img.height / 2) * scale;
      ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
      ctx.globalAlpha = 1.0;
    }

    layers.forEach(layer => {
      if (!layer.visible) return;
      const layerTime = (time * fluidity) - (ignoreDelay ? 0 : layer.delay);
      if (isPreview && layerTime < 0) return;

      layer.shapes.forEach(shape => {
        ctx.beginPath();
        ctx.strokeStyle = shape.color;
        ctx.lineWidth = shape.thickness;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (isPreview && shape.isAnimated) {
          const shapeProgress = Math.min(1, layerTime / 1000);
          drawShapePath(ctx, shape, shapeProgress);
        } else {
          drawShapePath(ctx, shape, 1);
        }
        ctx.stroke();

        if (!isPreview && selectedElement?.type === 'shape' && selectedElement.id === shape.id) {
          ctx.setLineDash([10, 5]);
          ctx.strokeStyle = '#3b82f6';
          ctx.strokeRect(shape.x - 5, shape.y - 5, shape.width + 10, shape.height + 10);
          ctx.setLineDash([]);
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(shape.x + shape.width, shape.y + shape.height, 12, 12);
        }
      });

      if (layer.nodes.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.thickness;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 0; i < layer.nodes.length; i++) {
          const node = layer.nodes[i];
          const prevNode = layer.nodes[i - 1];

          if (isPreview) {
            if (i === 0) {
              if (node.timestamp <= layerTime) ctx.moveTo(node.x, node.y);
            } else if (node.timestamp <= layerTime) {
              ctx.quadraticCurveTo(node.cx, node.cy, node.x, node.y);
            } else if (prevNode && prevNode.timestamp <= layerTime) {
              const t = Math.max(0, Math.min(1, (layerTime - prevNode.timestamp) / (node.timestamp - prevNode.timestamp)));
              const invT = 1 - t;
              const x = invT * invT * prevNode.x + 2 * invT * t * node.cx + t * t * node.x;
              const y = invT * invT * prevNode.y + 2 * invT * t * node.cy + t * t * node.y;
              ctx.quadraticCurveTo(invT * prevNode.x + t * node.cx, invT * prevNode.y + t * node.cy, x, y);
            }
          } else {
            if (i === 0) ctx.moveTo(node.x, node.y);
            else ctx.quadraticCurveTo(node.cx, node.cy, node.x, node.y);
          }
        }
        ctx.stroke();
      }

      if (!isPreview && layer.id === activeLayerId) {
        layer.nodes.forEach((node) => {
          // Ponto de controle
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(node.cx, node.cy, 6, 0, Math.PI * 2);
          ctx.fill();

          // Ponto principal
          ctx.fillStyle = layer.color;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Eixos de controle (linhas dos handles)
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(node.cx, node.cy);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      }

      // Draw Selection Box and Transform Handles
      if (!isPreview && layer.id === activeLayerId && selectedNodeIds.length > 0) {
        const selectedNodes = layer.nodes.filter(n => selectedNodeIds.includes(n.id));
        if (selectedNodes.length > 0) {
          const minX = Math.min(...selectedNodes.map(n => n.x));
          const minY = Math.min(...selectedNodes.map(n => n.y));
          const maxX = Math.max(...selectedNodes.map(n => n.x));
          const maxY = Math.max(...selectedNodes.map(n => n.y));
          const w = maxX - minX;
          const h = maxY - minY;

          ctx.strokeStyle = '#0ea5e9';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(minX - 5, minY - 5, w + 10, h + 10);
          ctx.setLineDash([]);

          // Handles
          ctx.fillStyle = '#0ea5e9';
          const handles = [{ x: minX - 5, y: minY - 5 }, { x: maxX + 5, y: minY - 5 }, { x: minX - 5, y: maxY + 5 }, { x: maxX + 5, y: maxY + 5 }];
          handles.forEach(h => {
            ctx.fillRect(h.x - 6, h.y - 6, 12, 12);
          });
        }
      }
    });

    if (!isPreview && drawMode === 'freehand' && isDrawingFreehand) {
      ctx.beginPath();
      ctx.arc(virtualMouse.x, virtualMouse.y, stabilizerRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(virtualMouse.x, virtualMouse.y);
      ctx.lineTo(physicalMouse.x, physicalMouse.y);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.stroke();
    }

    if (!isPreview && selectionBox) {
      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
      ctx.lineWidth = 1;
      ctx.fillRect(selectionBox.x, selectionBox.y, selectionBox.w, selectionBox.h);
      ctx.strokeRect(selectionBox.x, selectionBox.y, selectionBox.w, selectionBox.h);
    }
  }, [layers, activeLayerId, fluidity, drawMode, isDrawingFreehand, virtualMouse, physicalMouse, stabilizerRadius, selectedElement, bgImage, bgOpacity, resolution, ignoreDelay, selectionBox, selectedNodeIds]);

  const animate = useCallback((time: number) => {
    const frameInterval = 1000 / refreshRateLimit;
    const elapsed = time - lastFrameTimeRef.current;

    if (elapsed < frameInterval) {
      requestRef.current = requestAnimationFrame(animate);
      return;
    }
    lastFrameTimeRef.current = time - (elapsed % frameInterval);

    if (!startTimeRef.current) startTimeRef.current = time;
    const progress = time - startTimeRef.current;

    setPlaybackTime(progress);
    drawScene(progress, true);

    const maxLayerDelay = Math.max(...layers.map(l => l.delay));
    const maxTimestamp = Math.max(...layers.flatMap(l => l.nodes.map(p => p.timestamp)), 0);
    const totalDuration = (maxTimestamp + maxLayerDelay) / fluidity + 2000;

    if (progress < totalDuration) {
      requestRef.current = requestAnimationFrame(animate);
    } else {
      setIsPlaying(false);
      startTimeRef.current = null;
      if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    }
  }, [drawScene, layers, fluidity, refreshRateLimit]);

  useEffect(() => {
    if (isPlaying) {
      lastFrameTimeRef.current = performance.now();
      requestRef.current = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(requestRef.current);
      drawScene();
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [isPlaying, animate, drawScene]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isPlaying) return;
    const coords = getCanvasCoords(e);
    const activeLayer = layers.find(l => l.id === activeLayerId);
    if (!activeLayer) return;

    // Ctrl + Drag for Area Selection
    if (e.ctrlKey) {
      setIsAreaSelecting(true);
      setSelectionBox({ x: coords.x, y: coords.y, w: 0, h: 0 });
      return;
    }

    // Check for Transform Handles or Move Selection
    if (selectedNodeIds.length > 0) {
      const selectedNodes = activeLayer.nodes.filter(n => selectedNodeIds.includes(n.id));
      if (selectedNodes.length > 0) {
        const minX = Math.min(...selectedNodes.map(n => n.x));
        const minY = Math.min(...selectedNodes.map(n => n.y));
        const maxX = Math.max(...selectedNodes.map(n => n.x));
        const maxY = Math.max(...selectedNodes.map(n => n.y));
        const box = { x: minX - 5, y: minY - 5, w: maxX - minX + 10, h: maxY - minY + 10 };

        // Check handles
        const handleSize = 15;
        if (Math.abs(coords.x - box.x) < handleSize && Math.abs(coords.y - box.y) < handleSize) { setActiveTransformHandle('tl'); setIsResizing(true); return; }
        if (Math.abs(coords.x - (box.x + box.w)) < handleSize && Math.abs(coords.y - box.y) < handleSize) { setActiveTransformHandle('tr'); setIsResizing(true); return; }
        if (Math.abs(coords.x - box.x) < handleSize && Math.abs(coords.y - (box.y + box.h)) < handleSize) { setActiveTransformHandle('bl'); setIsResizing(true); return; }
        if (Math.abs(coords.x - (box.x + box.w)) < handleSize && Math.abs(coords.y - (box.y + box.h)) < handleSize) { setActiveTransformHandle('br'); setIsResizing(true); return; }

        // Check inside box for move
        if (coords.x >= box.x && coords.x <= box.x + box.w && coords.y >= box.y && coords.y <= box.y + box.h) {
          setIsDragging(true);
          setDragOffset({ x: coords.x, y: coords.y });
          return;
        }
      }
    }

    // Clear selection if clicking outside
    if (selectedNodeIds.length > 0 && !e.ctrlKey) {
      setSelectedNodeIds([]);
    }

    // Verifica se clicou em um nó para editar curva
    if (drawMode === 'nodes') {
      for (const node of activeLayer.nodes) {
        const distToNode = Math.hypot(coords.x - node.x, coords.y - node.y);
        if (distToNode < 12) {
          setDraggingNodeId(node.id);
          return;
        }
      }
    }

    if (drawMode === 'select') {
      // Check for nodes/control points editing in select mode
      for (const node of activeLayer.nodes) {
        const distToNode = Math.hypot(coords.x - node.x, coords.y - node.y);
        const distToControl = Math.hypot(coords.x - node.cx, coords.y - node.cy);
        // Allow dragging control point (axes) or the node itself if close enough
        if (distToNode < 12 || distToControl < 12) {
          setDraggingNodeId(node.id);
          return;
        }
      }

      let found = false;
      for (const layer of layers) {
        for (const s of layer.shapes) {
          const isOverResize = Math.hypot(coords.x - (s.x + s.width), coords.y - (s.y + s.height)) < 20;
          if (isOverResize) {
            setSelectedElement({ layerId: layer.id, type: 'shape', id: s.id });
            setIsResizing(true);
            found = true;
            break;
          }
          if (coords.x >= s.x && coords.x <= s.x + s.width && coords.y >= s.y && coords.y <= s.y + s.height) {
            setSelectedElement({ layerId: layer.id, type: 'shape', id: s.id });
            setIsDragging(true);
            setDragOffset({ x: coords.x - s.x, y: coords.y - s.y });
            found = true;
            break;
          }
        }
        if (found) break;
      }
      if (!found) setSelectedElement(null);
      return;
    }

    if (drawMode === 'shape') {
      setIsDrawingShape(true);
      const newShape: Shape = {
        id: Date.now(),
        type: selectedShapeType,
        x: coords.x,
        y: coords.y,
        width: 1,
        height: 1,
        color: activeLayer.color,
        thickness: activeLayer.thickness,
        isAnimated: true
      };
      setLayers(prev => prev.map(l => l.id === activeLayerId ? { ...l, shapes: [...l.shapes, newShape] } : l));
      setSelectedElement({ layerId: activeLayer.id, type: 'shape', id: newShape.id });
      return;
    }

    if (drawMode === 'nodes') {
      const lastNode = activeLayer.nodes[activeLayer.nodes.length - 1];
      const newNode: NodePoint = {
        id: Date.now(), x: coords.x, y: coords.y, cx: coords.x, cy: coords.y,
        timestamp: lastNode ? lastNode.timestamp + 500 : 0
      };
      setLayers(prev => prev.map(l => l.id === activeLayerId ? { ...l, nodes: [...l.nodes, newNode] } : l));
      setDraggingNodeId(newNode.id);
      return;
    }

    if (drawMode === 'freehand') {
      setIsDrawingFreehand(true);
      setVirtualMouse(coords);
      setPhysicalMouse(coords);
      const lastNode = activeLayer.nodes[activeLayer.nodes.length - 1];
      const timestampOffset = lastNode ? lastNode.timestamp : 0;
      const newNode: NodePoint = { id: Date.now(), x: coords.x, y: coords.y, cx: coords.x, cy: coords.y, timestamp: timestampOffset };
      setLayers(prev => prev.map(l => l.id === activeLayerId ? { ...l, nodes: [...l.nodes, newNode] } : l));
      startTimeRef.current = performance.now() - timestampOffset;
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPlaying) return;
    const coords = getCanvasCoords(e);

    if (isAreaSelecting && selectionBox) {
      setSelectionBox({
        ...selectionBox,
        w: coords.x - selectionBox.x,
        h: coords.y - selectionBox.y
      });
      return;
    }

    if (isDragging && selectedNodeIds.length > 0) {
      const dx = coords.x - dragOffset.x;
      const dy = coords.y - dragOffset.y;
      setLayers(prev => prev.map(l => l.id === activeLayerId ? {
        ...l,
        nodes: l.nodes.map(n => selectedNodeIds.includes(n.id) ? { ...n, x: n.x + dx, y: n.y + dy, cx: n.cx + dx, cy: n.cy + dy } : n)
      } : l));
      setDragOffset({ x: coords.x, y: coords.y });
      return;
    }

    if (isResizing && selectedNodeIds.length > 0 && activeTransformHandle) {
      const activeLayer = layers.find(l => l.id === activeLayerId);
      if (!activeLayer) return;
      const selectedNodes = activeLayer.nodes.filter(n => selectedNodeIds.includes(n.id));
      const minX = Math.min(...selectedNodes.map(n => n.x));
      const minY = Math.min(...selectedNodes.map(n => n.y));
      const maxX = Math.max(...selectedNodes.map(n => n.x));
      const maxY = Math.max(...selectedNodes.map(n => n.y));

      let scaleX = 1;
      let scaleY = 1;
      let originX = 0;
      let originY = 0;

      // Simplified scaling logic (relative to opposite corner)
      if (activeTransformHandle === 'br') {
        originX = minX; originY = minY;
        scaleX = (coords.x - originX) / (maxX - minX);
        scaleY = (coords.y - originY) / (maxY - minY);
      } else if (activeTransformHandle === 'tl') {
        originX = maxX; originY = maxY;
        scaleX = (originX - coords.x) / (maxX - minX);
        scaleY = (originY - coords.y) / (maxY - minY);
      }
      // ... other handles omitted for brevity but follow similar logic

      if (Math.abs(maxX - minX) > 1 && Math.abs(maxY - minY) > 1) {
        setLayers(prev => prev.map(l => l.id === activeLayerId ? {
          ...l,
          nodes: l.nodes.map(n => selectedNodeIds.includes(n.id) ? {
            ...n,
            x: originX + (n.x - originX) * scaleX,
            y: originY + (n.y - originY) * scaleY,
            cx: originX + (n.cx - originX) * scaleX,
            cy: originY + (n.cy - originY) * scaleY
          } : n)
        } : l));
      }
      return;
    }

    // Edição de curva - mantendo clicado
    if (draggingNodeId) {
      const activeLayer = layers.find(l => l.id === activeLayerId);
      if (activeLayer) {
        setLayers(prev => prev.map(l => l.id === activeLayerId ? {
          ...l,
          nodes: l.nodes.map(n => n.id === draggingNodeId
            ? { ...n, cx: coords.x, cy: coords.y }
            : n
          )
        } : l));
      }
      return;
    }

    if (isResizing && selectedElement?.type === 'shape') {
      setLayers(prev => prev.map(l => l.id === selectedElement.layerId ? {
        ...l,
        shapes: l.shapes.map(s => s.id === selectedElement.id ? { ...s, width: coords.x - s.x, height: coords.y - s.y } : s)
      } : l));
    } else if (isDragging && selectedElement?.type === 'shape') {
      setLayers(prev => prev.map(l => l.id === selectedElement.layerId ? {
        ...l,
        shapes: l.shapes.map(s => s.id === selectedElement.id ? { ...s, x: coords.x - dragOffset.x, y: coords.y - dragOffset.y } : s)
      } : l));
    }

    if (isDrawingShape && selectedElement?.type === 'shape') {
      setLayers(prev => prev.map(l => l.id === activeLayerId ? {
        ...l,
        shapes: l.shapes.map(s => s.id === selectedElement.id ? { ...s, width: coords.x - s.x, height: coords.y - s.y } : s)
      } : l));
    }

    if (isDrawingFreehand) {
      setPhysicalMouse(coords);
      const dx = coords.x - virtualMouse.x;
      const dy = coords.y - virtualMouse.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > stabilizerRadius) {
        const angle = Math.atan2(dy, dx);
        const nx = virtualMouse.x + Math.cos(angle) * (distance - stabilizerRadius);
        const ny = virtualMouse.y + Math.sin(angle) * (distance - stabilizerRadius);

        const activeLayer = layers.find(l => l.id === activeLayerId);
        if (activeLayer) {
          const now = performance.now();
          const timestamp = now - (startTimeRef.current || now);
          const lastNode = activeLayer.nodes[activeLayer.nodes.length - 1];
          const newNode: NodePoint = {
            id: Date.now(), x: nx, y: ny,
            cx: lastNode ? (lastNode.x + nx) / 2 : nx,
            cy: lastNode ? (lastNode.y + ny) / 2 : ny,
            timestamp
          };
          setLayers(prev => prev.map(l => l.id === activeLayerId ? { ...l, nodes: [...l.nodes, newNode] } : l));
        }
        setVirtualMouse({ x: nx, y: ny });
      }
    }
  };

  const handleMouseUp = () => {
    if (isDrawingFreehand || isDrawingShape || isDragging || isResizing || draggingNodeId !== null || isAreaSelecting) {
      saveHistory(layers);
    }

    if (isAreaSelecting && selectionBox) {
      const activeLayer = layers.find(l => l.id === activeLayerId);
      if (activeLayer) {
        const x = Math.min(selectionBox.x, selectionBox.x + selectionBox.w);
        const y = Math.min(selectionBox.y, selectionBox.y + selectionBox.h);
        const w = Math.abs(selectionBox.w);
        const h = Math.abs(selectionBox.h);

        const selected = activeLayer.nodes.filter(n =>
          n.x >= x && n.x <= x + w && n.y >= y && n.y <= y + h
        ).map(n => n.id);
        setSelectedNodeIds(selected);
      }
      setSelectionBox(null);
      setIsAreaSelecting(false);
      // Don't clear other states immediately to allow chaining
      return;
    }

    setDraggingNodeId(null);
    setEditingControlPoint(null);
    setIsDragging(false);
    setIsResizing(false);
    setActiveTransformHandle(null);
    setIsDrawingFreehand(false);
    setIsDrawingShape(false);
    if (drawMode === 'freehand') startTimeRef.current = null;
  };

  const exportVideo = () => {
    isExportingRef.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const stream = canvas.captureStream(refreshRateLimit);
    const bitsPerSecond = resolution === '4k' ? 80000000 : resolution === '1080p' ? 50000000 : 25000000; // Increased bitrate for sharpness
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: bitsPerSecond });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      isExportingRef.current = false;
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `render_${resolution}_${Date.now()}.webm`;
      a.click();
    };

    mediaRecorderRef.current = recorder;
    recorder.start();
    setIsPlaying(true);
    setShowExportMenu(false);
    startTimeRef.current = null;
  };

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setBgImage(url);
      const img = new Image();
      img.src = url;
      img.onload = () => { bgImgRef.current = img; drawScene(); };
    }
  };

  const autoStabilize = () => {
    setLayers(prev => prev.map(layer => {
      if (layer.id !== activeLayerId || layer.nodes.length < 3) return layer;
      const smoothedNodes = layer.nodes.map((node, i, arr) => {
        if (i === 0 || i === arr.length - 1) return node;
        const prev = arr[i - 1];
        const next = arr[i + 1];
        return {
          ...node,
          x: (prev.x + node.x + next.x) / 3,
          y: (prev.y + node.y + next.y) / 3,
          cx: (prev.x + next.x) / 2,
          cy: (prev.y + next.y) / 2,
        };
      });
      return { ...layer, nodes: smoothedNodes };
    }));
  };

  const selectedShapeData = selectedElement?.type === 'shape'
    ? layers.find(l => l.id === selectedElement.layerId)?.shapes.find(s => s.id === selectedElement.id)
    : null;

  const deleteNode = (id: number) => {
    setLayers(prev => prev.map(l => l.id === activeLayerId ? { ...l, nodes: l.nodes.filter(n => n.id !== id) } : l));
  };

  const createLayer = () => {
    const newId = Date.now();
    setLayers([...layers, { id: newId, name: `Camada ${layers.length + 1}`, visible: true, nodes: [], shapes: [], color: '#ffffff', thickness: 4, delay: 0 }]);
    setActiveLayerId(newId);
  };

  const exportJSON = () => {
    setExportFileName(`project_${Date.now()}`);
    setShowJsonExportModal(true);
  };

  const confirmExportJSON = () => {
    const data = JSON.stringify({ layers, resolution });
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFileName.endsWith('.json') ? exportFileName : exportFileName + '.json'}`;
    a.click();
    setShowJsonExportModal(false);
  };

  const importJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.layers) setLayers(data.layers);
        if (data.resolution) setResolution(data.resolution);
        setHistory([data.layers]);
        setCurrentStep(0);
      } catch (err) {
        console.error("Invalid JSON", err);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex h-screen w-full font-sans overflow-hidden select-none bg-gray-50 text-gray-900">
      <style jsx global>{`
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #f3f4f6; }
        ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #9ca3af; }
      `}</style>

      <LeftSidebar
        layers={layers} setLayers={setLayers}
        activeLayerId={activeLayerId} setActiveLayerId={setActiveLayerId} createLayer={createLayer}
        bgImage={bgImage} handleBgUpload={handleBgUpload} bgOpacity={bgOpacity} setBgOpacity={setBgOpacity}
        clearBgImage={() => { setBgImage(null); bgImgRef.current = null; drawScene(); }}
        exportJSON={exportJSON} importJSON={importJSON}
      />

      <main className="flex-1 flex flex-col relative">
        <header className="h-16 border-b border-gray-200 bg-white/90 backdrop-blur-xl flex items-center justify-between px-8 z-20 shadow-sm">
          <div className="flex items-center gap-6">
            <button onClick={() => setIsPlaying(!isPlaying)} className={`flex items-center gap-3 px-8 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-md ${isPlaying ? 'bg-red-600 text-white shadow-red-600/20' : 'bg-gray-900 text-white hover:bg-gray-800'}`}>
              {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />} {isPlaying ? 'Stop' : 'Play Preview'}
            </button>

            <div className="flex bg-gray-50 border border-gray-200 rounded-2xl p-1 gap-1">
              <button onClick={undo} disabled={currentStep <= 0} className={`p-2.5 rounded-xl transition-all text-gray-500 ${currentStep <= 0 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-gray-200 text-gray-800'}`} title="Desfazer"><Undo2 size={16} /></button>
              <button onClick={redo} disabled={currentStep >= history.length - 1} className={`p-2.5 rounded-xl transition-all text-gray-500 ${currentStep >= history.length - 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-gray-200 text-gray-800'}`} title="Refazer"><Redo2 size={16} /></button>
            </div>

            <div className="flex bg-gray-50 border border-gray-200 rounded-2xl p-1 gap-1">
              <button onClick={() => setDrawMode('select')} className={`p-2.5 rounded-xl transition-all ${drawMode === 'select' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-200 hover:text-gray-800'}`} title="Seleção"><MousePointer2 size={16} /></button>
              <button onClick={() => setDrawMode('freehand')} className={`p-2.5 rounded-xl transition-all ${drawMode === 'freehand' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-200 hover:text-gray-800'}`} title="Livre"><Pencil size={16} /></button>
              <button onClick={() => setDrawMode('nodes')} className={`p-2.5 rounded-xl transition-all ${drawMode === 'nodes' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-200 hover:text-gray-800'}`} title="Nós"><Spline size={16} /></button>
              <button onClick={() => setDrawMode('shape')} className={`p-2.5 rounded-xl transition-all ${drawMode === 'shape' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-200 hover:text-gray-800'}`} title="Formas"><Square size={16} /></button>
            </div>

            {drawMode === 'shape' && (
              <div className="flex bg-gray-50 border border-gray-200 rounded-2xl p-1 gap-1 animate-in slide-in-from-left duration-200 shadow-md">
                <button onClick={() => setSelectedShapeType('square')} className={`p-2.5 rounded-xl transition-all ${selectedShapeType === 'square' ? 'bg-gray-200 text-gray-800' : 'text-gray-500 hover:text-gray-800'}`}><Square size={14} /></button>
                <button onClick={() => setSelectedShapeType('circle')} className={`p-2.5 rounded-xl transition-all ${selectedShapeType === 'circle' ? 'bg-gray-200 text-gray-800' : 'text-gray-500 hover:text-gray-800'}`}><Circle size={14} /></button>
                <button onClick={() => setSelectedShapeType('triangle')} className={`p-2.5 rounded-xl transition-all ${selectedShapeType === 'triangle' ? 'bg-gray-200 text-gray-800' : 'text-gray-500 hover:text-gray-800'}`}><Triangle size={14} /></button>
              </div>
            )}

            <button onClick={() => setIgnoreDelay(!ignoreDelay)} className={`p-2.5 rounded-xl transition-all border ${ignoreDelay ? 'bg-amber-100 border-amber-400 text-amber-600' : 'border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-800'}`} title="Ignorar Delay">
              <Clock size={16} />
            </button>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative">
              <button onClick={() => setShowExportMenu(!showExportMenu)} className="flex items-center gap-3 px-6 py-2.5 bg-emerald-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-600/20">
                <Video size={16} /> Exportar <ChevronDown size={12} />
              </button>
              {showExportMenu && (
                <div className="absolute top-full right-0 mt-2 border border-gray-200 rounded-xl p-3 flex flex-col gap-2 z-50 w-48 shadow-xl animate-in fade-in zoom-in-95 duration-200 bg-white">
                  <span className="text-[10px] font-bold uppercase text-gray-400 tracking-widest">Resolução</span>
                  <div className="grid grid-cols-3 gap-1 mb-2">
                    {(['720p', '1080p', '4k'] as Resolution[]).map(res => (
                      <button key={res} onClick={() => setResolution(res)} className={`py-1.5 text-[9px] font-bold border rounded transition-all ${resolution === res ? 'bg-blue-600 border-blue-500 text-white' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>{res}</button>
                    ))}
                  </div>
                  <button onClick={exportVideo} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-500">Renderizar</button>
                </div>
              )}
            </div>
            <div className="h-8 w-px bg-gray-200 mx-2" />
            <button onClick={() => setCanvasTheme(t => t === 'dark' ? 'light' : 'dark')} className="p-3 text-gray-500 hover:text-blue-500 transition-colors" title="Alternar Fundo da Tela">
              {canvasTheme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
            </button>
            <button onClick={() => setLayers(layers.map(l => l.id === activeLayerId ? { ...l, nodes: [], shapes: [] } : l))} className="p-3 text-gray-500 hover:text-red-500 transition-colors" title="Limpar Camada"><Eraser size={22} /></button>
          </div>
        </header>

        <section className="flex-1 relative flex items-center justify-center p-12 overflow-hidden [background-size:64px_64px] bg-[radial-gradient(#d1d5db_1.5px,transparent_1.5px)] bg-gray-100">
          <canvas
            ref={canvasRef}
            width={RESOLUTIONS[resolution].w}
            height={RESOLUTIONS[resolution].h}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className={`w-full h-auto max-h-full aspect-video rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] border border-gray-300 cursor-crosshair touch-none transition-colors duration-300 ${canvasTheme === 'dark' ? 'bg-black' : 'bg-white'}`}
          />
          {!isPlaying && !bgImage && layers.find(l => l.id === activeLayerId)?.nodes.length === 0 && (
            <div className="absolute pointer-events-none text-gray-400 flex flex-col items-center gap-4 mix-blend-difference">
              <Maximize size={80} strokeWidth={0.5} className="animate-pulse" />
              <span className="text-[10px] uppercase font-bold tracking-[0.4em]">Resolução Ativa: {resolution}</span>
            </div>
          )}
        </section>
      </main>

      <RightSidebar
        layers={layers} setLayers={setLayers}
        activeLayerId={activeLayerId} selectedShapeData={selectedShapeData}
        autoStabilize={autoStabilize} stabilizerRadius={stabilizerRadius} setStabilizerRadius={setStabilizerRadius}
        refreshRateLimit={refreshRateLimit} setRefreshRateLimit={setRefreshRateLimit}
        fluidity={fluidity} setFluidity={setFluidity} realFPS={realFPS}
        deleteNode={deleteNode} drawMode={drawMode}
      />

      {showJsonExportModal && (
        <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white border border-gray-200 p-6 rounded-xl w-96 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-gray-900">Salvar Projeto</h3>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold text-gray-500 tracking-widest">Nome do Arquivo</label>
              <input type="text" value={exportFileName} onChange={(e) => setExportFileName(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded p-2 text-xs text-gray-900 outline-none focus:border-blue-600" autoFocus />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setShowJsonExportModal(false)} className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700">Cancelar</button>
              <button onClick={confirmExportJSON} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg">Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
