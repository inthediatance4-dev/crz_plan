import { useEffect, useMemo, useRef, useState } from 'react';
import PrimaryAction from './PrimaryAction.jsx';

const DEFAULT_COLOR = '#1f2937';
const DEFAULT_SIZE = 6;
const CANVAS_HEIGHT = 360;

function getPointerPosition(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

export default function DrawingPad({ onUseDrawing }) {
  const canvasRef = useRef(null);
  const historyRef = useRef([]);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);

  const [tool, setTool] = useState('brush');
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [brushSize, setBrushSize] = useState(DEFAULT_SIZE);
  const [canUndo, setCanUndo] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);

  const activeColor = useMemo(() => (tool === 'eraser' ? '#ffffff' : color), [tool, color]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const context = canvas.getContext('2d');

    function syncCanvasSize() {
      const ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth || 640;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(CANVAS_HEIGHT * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, CANVAS_HEIGHT);
      historyRef.current = [];
      setCanUndo(false);
      setHasDrawing(false);
    }

    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize);
    return () => window.removeEventListener('resize', syncCanvasSize);
  }, []);

  function pushHistory() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return;
    }

    historyRef.current.push(context.getImageData(0, 0, canvas.width, canvas.height));
    if (historyRef.current.length > 20) {
      historyRef.current.shift();
    }
    setCanUndo(historyRef.current.length > 0);
  }

  function drawSegment(fromPoint, toPoint) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !fromPoint || !toPoint) {
      return;
    }

    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = brushSize;
    context.strokeStyle = activeColor;
    context.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    context.beginPath();
    context.moveTo(fromPoint.x, fromPoint.y);
    context.lineTo(toPoint.x, toPoint.y);
    context.stroke();
    context.restore();
  }

  function handlePointerDown(event) {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    pushHistory();
    drawingRef.current = true;
    lastPointRef.current = getPointerPosition(event, canvas);
    canvas.setPointerCapture(event.pointerId);
    setHasDrawing(true);
  }

  function handlePointerMove(event) {
    const canvas = canvasRef.current;
    if (!canvas || !drawingRef.current) {
      return;
    }

    const nextPoint = getPointerPosition(event, canvas);
    drawSegment(lastPointRef.current, nextPoint);
    lastPointRef.current = nextPoint;
  }

  function finishStroke(event) {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    drawingRef.current = false;
    lastPointRef.current = null;
    if (event?.pointerId != null && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  }

  function handleUndo() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const snapshot = historyRef.current.pop();
    if (!canvas || !context || !snapshot) {
      return;
    }

    context.putImageData(snapshot, 0, 0);
    setCanUndo(historyRef.current.length > 0);
    setHasDrawing(true);
  }

  function handleClear() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return;
    }

    pushHistory();
    context.save();
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.restore();
    setHasDrawing(false);
  }

  function handleUseDrawing() {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawing) {
      return;
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        return;
      }

      const file = new File([blob], `mood-drawing-${Date.now()}.png`, {
        type: 'image/png'
      });
      onUseDrawing?.(file);
    }, 'image/png');
  }

  return (
    <div className="drawing-pad">
      <div className="drawing-pad__toolbar">
        <div className="drawing-pad__toolset">
          <button
            type="button"
            className={`drawing-pad__chip${tool === 'brush' ? ' is-active' : ''}`}
            onClick={() => setTool('brush')}
          >
            画笔
          </button>
          <button
            type="button"
            className={`drawing-pad__chip${tool === 'eraser' ? ' is-active' : ''}`}
            onClick={() => setTool('eraser')}
          >
            橡皮
          </button>
        </div>

        <label className="drawing-pad__field">
          <span>颜色</span>
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            disabled={tool === 'eraser'}
          />
        </label>

        <label className="drawing-pad__field drawing-pad__field--range">
          <span>笔粗</span>
          <input
            type="range"
            min="2"
            max="24"
            step="1"
            value={brushSize}
            onChange={(event) => setBrushSize(Number(event.target.value))}
          />
          <strong>{brushSize}px</strong>
        </label>

        <div className="drawing-pad__actions">
          <button type="button" className="drawing-pad__chip" onClick={handleUndo} disabled={!canUndo}>
            撤销
          </button>
          <button type="button" className="drawing-pad__chip" onClick={handleClear}>
            清空
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="drawing-pad__canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerLeave={finishStroke}
      />

      <div className="drawing-pad__footer">
        <p className="drawing-pad__hint">直接在这里画一个快速草图，完成后就能拿去解读。</p>
        <PrimaryAction onClick={handleUseDrawing} disabled={!hasDrawing}>
          使用当前画板
        </PrimaryAction>
      </div>
    </div>
  );
}
