// The layers of the picture shift with the mouse, as on the mod's title screen.
const layers = document.querySelectorAll('.scene [data-depth]');
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  document.querySelector('header').addEventListener('mousemove', e => {
    const x = e.clientX / innerWidth - 0.5;
    const y = e.clientY / innerHeight - 0.5;
    for (const layer of layers) {
      layer.style.transform = `translate(${-x * layer.dataset.depth}px, ${-y * layer.dataset.depth * 0.4}px)`;
    }
  });
}
