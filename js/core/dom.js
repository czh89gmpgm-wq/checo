// Endings like -e never break after the hyphen at the end of a line.
export const keepEndings = (text) => text.replace(/(^|[ (])-(?=\p{L})/gu, '$1\u2011').replace(/(\p{L})-(?=[ .,:]|$)/gu, '$1\u2011');

// Small helper to build HTML elements safely (text is never read as HTML).
// Example: el('button', { class: 'primary', onclick: start }, 'Start')
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value == null) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'checked' || key === 'disabled') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return node;
}
