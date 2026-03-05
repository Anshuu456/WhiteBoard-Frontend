import {
    useRef,
    useEffect,
    forwardRef,
    useImperativeHandle,
    useCallback,
} from 'react';
import { v4 as uuidv4 } from 'uuid';
import socket from '../socket';
import useWhiteboardStore from '../store/useWhiteboardStore';

// Redraw every stroke in the store onto the canvas context
function redrawAll(ctx, strokes) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    strokes.forEach((stroke) => drawStroke(ctx, stroke));
}

// Draw a single stroke object
function drawStroke(ctx, stroke) {
    if (!stroke || !stroke.points || stroke.points.length === 0) return;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = stroke.tool === 'eraser' ? '#0F1117' : stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.fillStyle = stroke.color;

    switch (stroke.tool) {
        case 'pen':
        case 'eraser': {
            if (stroke.points.length === 1) {
                // Draw a dot for a single tap
                ctx.beginPath();
                ctx.arc(stroke.points[0][0], stroke.points[0][1], stroke.size / 2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.moveTo(stroke.points[0][0], stroke.points[0][1]);
                for (let i = 1; i < stroke.points.length; i++) {
                    ctx.lineTo(stroke.points[i][0], stroke.points[i][1]);
                }
                ctx.stroke();
            }
            break;
        }

        case 'line': {
            const [x1, y1] = stroke.points[0];
            const [x2, y2] = stroke.points[stroke.points.length - 1];
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            break;
        }

        case 'rect': {
            const [rx, ry] = stroke.points[0];
            const [rx2, ry2] = stroke.points[stroke.points.length - 1];
            ctx.beginPath();
            ctx.strokeRect(rx, ry, rx2 - rx, ry2 - ry);
            break;
        }

        case 'circle': {
            const [cx1, cy1] = stroke.points[0];
            const [cx2, cy2] = stroke.points[stroke.points.length - 1];
            const radiusX = Math.abs(cx2 - cx1) / 2;
            const radiusY = Math.abs(cy2 - cy1) / 2;
            const centerX = cx1 + (cx2 - cx1) / 2;
            const centerY = cy1 + (cy2 - cy1) / 2;
            ctx.beginPath();
            ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
            ctx.stroke();
            break;
        }

        case 'text': {
            if (stroke.text) {
                ctx.font = `${stroke.size * 4 + 8}px Space Grotesk, Inter, sans-serif`;
                ctx.fillStyle = stroke.color;
                ctx.fillText(stroke.text, stroke.points[0][0], stroke.points[0][1]);
            }
            break;
        }

        default:
            break;
    }

    ctx.restore();
}

// ─── Canvas Component ───────────────────────────────────────────────────────
const Canvas = forwardRef(function Canvas({ roomId }, ref) {
    const canvasEl = useRef(null);
    const isDrawing = useRef(false);
    const currentStroke = useRef(null);
    const textInputRef = useRef(null);

    const { tool, color, brushSize, strokes, addStroke, pushUndo } = useWhiteboardStore();

    // Expose the canvas element and redraw function to parent (Room.jsx via ref)
    useImperativeHandle(ref, () => ({
        getCanvas: () => canvasEl.current,
        redraw: () => {
            const ctx = canvasEl.current?.getContext('2d');
            if (ctx) redrawAll(ctx, useWhiteboardStore.getState().strokes);
        },
    }));

    // Resize canvas to fill the container, preserving drawings
    useEffect(() => {
        const canvas = canvasEl.current;
        if (!canvas) return;

        const resize = () => {
            const { width, height } = canvas.parentElement.getBoundingClientRect();
            // Save current content
            const imageData = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
            canvas.width = width;
            canvas.height = height;
            // Restore
            const ctx = canvas.getContext('2d');
            ctx.putImageData(imageData, 0, 0);
            redrawAll(ctx, useWhiteboardStore.getState().strokes);
        };

        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(canvas.parentElement);
        return () => ro.disconnect();
    }, []);

    // Re-render whenever strokes array changes (new stroke added or cleared)
    useEffect(() => {
        const canvas = canvasEl.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        redrawAll(ctx, strokes);
    }, [strokes]);

    // Get mouse or touch position relative to canvas
    const getPos = useCallback((e) => {
        const canvas = canvasEl.current;
        const rect = canvas.getBoundingClientRect();
        if (e.touches) {
            return [e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top];
        }
        return [e.clientX - rect.left, e.clientY - rect.top];
    }, []);

    // ── Pointer Down ──
    const onPointerDown = useCallback(
        (e) => {
            if (e.button !== undefined && e.button !== 0) return; // only left click
            const [x, y] = getPos(e);

            // Text tool: show floating input at click position
            if (tool === 'text') {
                showTextInput(x, y);
                return;
            }

            isDrawing.current = true;
            // Save undo snapshot BEFORE starting this new stroke
            pushUndo([...useWhiteboardStore.getState().strokes]);

            currentStroke.current = {
                id: uuidv4(),
                tool,
                color,
                size: tool === 'eraser' ? brushSize * 4 : brushSize,
                points: [[x, y]],
            };
        },
        [tool, color, brushSize, pushUndo, getPos]
    );

    // ── Pointer Move ──
    const onPointerMove = useCallback(
        (e) => {
            const [x, y] = getPos(e);

            // Broadcast cursor to other users (throttled by browser event rate)
            socket.emit('cursor-move', { roomId, x, y });

            if (!isDrawing.current || !currentStroke.current) return;
            currentStroke.current.points.push([x, y]);

            // Live preview: redraw base + current stroke
            const canvas = canvasEl.current;
            const ctx = canvas.getContext('2d');
            redrawAll(ctx, useWhiteboardStore.getState().strokes);
            drawStroke(ctx, currentStroke.current);
        },
        [roomId, getPos]
    );

    // ── Pointer Up ──
    const onPointerUp = useCallback(() => {
        if (!isDrawing.current || !currentStroke.current) return;
        isDrawing.current = false;

        const stroke = currentStroke.current;
        currentStroke.current = null;

        // Add to local store (triggers re-render + redraw)
        addStroke(stroke);

        // Emit to server for broadcasting to other users
        socket.emit('draw-stroke', { roomId, stroke });
    }, [addStroke, roomId]);

    // ── Text input helper ──
    const showTextInput = useCallback(
        (x, y) => {
            const canvas = canvasEl.current;
            const rect = canvas.getBoundingClientRect();

            // Create an invisible textarea positioned over the canvas
            const input = document.createElement('textarea');
            input.style.cssText = `
        position: fixed;
        left: ${rect.left + x}px;
        top: ${rect.top + y - 10}px;
        font-size: ${brushSize * 4 + 8}px;
        font-family: 'Space Grotesk', sans-serif;
        color: ${color};
        background: transparent;
        border: 1px dashed ${color};
        outline: none;
        resize: none;
        min-width: 120px;
        min-height: 40px;
        z-index: 9999;
        padding: 2px 4px;
        border-radius: 4px;
        caret-color: ${color};
      `;
            document.body.appendChild(input);
            input.focus();
            textInputRef.current = input;

            const commit = () => {
                const text = input.value.trim();
                document.body.removeChild(input);
                textInputRef.current = null;
                if (!text) return;

                pushUndo([...useWhiteboardStore.getState().strokes]);
                const stroke = {
                    id: uuidv4(),
                    tool: 'text',
                    color,
                    size: brushSize,
                    points: [[x, y]],
                    text,
                };
                addStroke(stroke);
                socket.emit('draw-stroke', { roomId, stroke });
            };

            input.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter' && !ev.shiftKey) {
                    ev.preventDefault();
                    commit();
                }
                if (ev.key === 'Escape') {
                    document.body.removeChild(input);
                    textInputRef.current = null;
                }
            });
            input.addEventListener('blur', commit);
        },
        [color, brushSize, addStroke, pushUndo, roomId]
    );

    // Cursor style based on active tool
    const cursorStyle = {
        pen: 'crosshair',
        eraser: 'cell',
        rect: 'crosshair',
        circle: 'crosshair',
        line: 'crosshair',
        text: 'text',
    }[tool] || 'crosshair';

    return (
        <canvas
            ref={canvasEl}
            id="whiteboard-canvas"
            className="whiteboard-canvas"
            style={{ cursor: cursorStyle }}
            onMouseDown={onPointerDown}
            onMouseMove={onPointerMove}
            onMouseUp={onPointerUp}
            onMouseLeave={onPointerUp}
            onTouchStart={(e) => { e.preventDefault(); onPointerDown(e); }}
            onTouchMove={(e) => { e.preventDefault(); onPointerMove(e); }}
            onTouchEnd={onPointerUp}
        />
    );
});

export default Canvas;
