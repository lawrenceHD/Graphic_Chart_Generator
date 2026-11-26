// Brings a sheet to the top of the drafting table. Only the table scrolls (scrollIntoView would also move
// the page and push the top bar out of view); under the table CSS zoom the box is measured in screen
// pixels and the margin in CSS pixels, hence the scale.
export function jumpToSheet(id: string): void {
  const node = document.querySelector(`[data-sheet="${CSS.escape(id)}"]`);
  const table = node?.closest('.drafting');
  if (!(node instanceof HTMLElement) || !(table instanceof HTMLElement)) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = node.getBoundingClientRect();
  const scale = node.offsetHeight > 0 ? box.height / node.offsetHeight : 1;
  const margin = (Number.parseFloat(getComputedStyle(node).scrollMarginTop) || 0) * scale;
  const top = table.scrollTop + box.top - table.getBoundingClientRect().top - margin;
  table.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
}
