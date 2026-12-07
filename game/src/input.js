// Keyboard and mouse input, translated into one small control state.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys, mouse: { x: 980, y: 420, down: false }, pressed: new Set(),
    axis() {
      let x = 0, y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      const length = Math.hypot(x, y) || 1;
      return { x: x / length, y: y / length, active: x !== 0 || y !== 0 };
    },
    held(code) { return keys.has(code); },
    take(code) {
      const hit = input.pressed.has(code);
      input.pressed.delete(code);
      return hit;
    },
    endFrame() { input.pressed.clear(); },
  };
  addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
    keys.add(event.code);
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', () => keys.clear());
  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', (event) => { point(event); input.mouse.down = true; input.pressed.add('Mouse'); });
  addEventListener('pointerup', () => { input.mouse.down = false; });
  return input;
}
