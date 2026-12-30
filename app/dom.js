/** h("button.primaire", { onclick }, "Texte") : le texte n'est jamais interprété comme du HTML. */
export function h(balise, props, ...enfants) {
  const [nom, ...classes] = balise.split(".");
  const el = document.createElement(nom || "div");
  if (classes.length) el.className = classes.join(" ");
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === "style") for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k.startsWith("on") || k in el && !k.startsWith("aria")) el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...enfants.flat(Infinity).filter((e) => e != null && e !== false));
  return el;
}
export const mettre = (el, ...enfants) => el.replaceChildren(...enfants.flat(Infinity).filter((e) => e != null && e !== false));
export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
