import { create } from 'zustand';

const useWhiteboardStore = create((set) => ({
    // Currently active tool
    tool: 'pen', // 'pen' | 'eraser' | 'rect' | 'circle' | 'line' | 'text'
    setTool: (tool) => set({ tool }),

    // Drawing color
    color: '#A78BFA', // default: purple
    setColor: (color) => set({ color }),

    // Brush size
    brushSize: 4,
    setBrushSize: (brushSize) => set({ brushSize }),

    // All strokes rendered on canvas (received or drawn locally)
    strokes: [],
    addStroke: (stroke) => set((state) => ({ strokes: [...state.strokes, stroke] })),
    setStrokes: (strokes) => set({ strokes }),
    clearStrokes: () => set({ strokes: [] }),

    // Undo history: stack of stroke arrays (one snapshot per action)
    undoStack: [],
    pushUndo: (snapshot) =>
        set((state) => ({ undoStack: [...state.undoStack, snapshot] })),
    popUndo: () =>
        set((state) => {
            const stack = [...state.undoStack];
            const prev = stack.pop();
            return { strokes: prev ?? [], undoStack: stack };
        }),

    // Connected users count
    userCount: 1,
    setUserCount: (userCount) => set({ userCount }),

    // Other users' cursors: { [socketId]: { x, y } }
    cursors: {},
    setCursor: (userId, pos) =>
        set((state) => ({ cursors: { ...state.cursors, [userId]: pos } })),
    removeCursor: (userId) =>
        set((state) => {
            const cursors = { ...state.cursors };
            delete cursors[userId];
            return { cursors };
        }),
}));

export default useWhiteboardStore;
