export interface NodePoint {
    id: number;
    x: number;
    y: number;
    cx: number;
    cy: number;
    timestamp: number;
}

export interface Shape {
    id: number;
    type: 'circle' | 'square' | 'triangle';
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    thickness: number;
    isAnimated: boolean;
}

export interface Layer {
    id: number;
    name: string;
    visible: boolean;
    nodes: NodePoint[];
    shapes: Shape[];
    color: string;
    thickness: number;
    delay: number;
}

export type DrawMode = 'freehand' | 'nodes' | 'shape' | 'select';
export type ShapeType = 'circle' | 'square' | 'triangle';
export type Resolution = '720p' | '1080p' | '4k';

export const RESOLUTIONS = {
    '720p': { w: 1280, h: 720 },
    '1080p': { w: 1920, h: 1080 },
    '4k': { w: 3840, h: 2160 }
};
