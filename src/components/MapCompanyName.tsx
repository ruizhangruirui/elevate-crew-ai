import { useEffect, useRef } from "react";

/** Wrap company names between words and fit unusually long words to their slot. */
export function MapCompanyName({ name }: { name: string }) {
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = label.current;
    if (!element) return;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    const fit = () => {
      const style = getComputedStyle(element);
      const width = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      if (width <= 0) return;
      context.font = `${style.fontWeight} 14px ${style.fontFamily}`;
      const longest = Math.max(...name.split(/\s+/u).map((word) => context.measureText(word).width), 1);
      element.style.fontSize = `${Math.min(14, 14 * width / longest)}px`;
    };
    const observer = new ResizeObserver(fit);
    if (element.parentElement) observer.observe(element.parentElement);
    fit();
    let active = true;
    void document.fonts.ready.then(() => { if (active) fit(); });
    return () => { active = false; observer.disconnect(); };
  }, [name]);

  return <span ref={label} title={name} className="block w-full break-normal px-1 text-sm font-semibold leading-5 [hyphens:none]">
    {name.split(/\s+/u).map((word, index) => <span key={`${index}-${word}`}>{index > 0 && " "}<span className="inline-block whitespace-nowrap">{word}</span></span>)}
  </span>;
}