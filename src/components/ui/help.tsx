import { Info } from "lucide-react";
import { useEffect, useId, useState, type ComponentProps } from "react";

type Props = ComponentProps<"button"> & { hint: string };

export function HelpButton({ hint, children, onClick, ...props }: Props) {
  const id = useId();
  const [position, setPosition] = useState<{left: number; top?: number; bottom?: number}>();
  function show(button: HTMLButtonElement) {
    if (props["aria-expanded"]) return;
    const rect = button.getBoundingClientRect();
    const width = Math.min(264, window.innerWidth - 24);
    setPosition({
      left: Math.max(12, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - 12)),
      ...(rect.bottom + 128 > window.innerHeight
        ? { bottom: window.innerHeight - rect.top + 5 }
        : { top: rect.bottom + 5 }),
    });
  }
  useEffect(() => {
    if (!position) return;
    const close = () => setPosition(undefined);
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", escape);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [position]);

  return <>
    <button type="button" {...props} aria-describedby={id}
      onPointerEnter={e => { if (e.pointerType === "mouse") show(e.currentTarget); }}
      onPointerLeave={e => { if (e.pointerType === "mouse") setPosition(undefined); }}
      onFocus={e => show(e.currentTarget)} onBlur={() => setPosition(undefined)}
      onClick={e => {
        if (onClick) { setPosition(undefined); onClick(e); }
        else show(e.currentTarget);
      }}>{children}</button>
    <span role="tooltip" id={id} className="hint" hidden={!position} style={position}>{hint}</span>
  </>;
}

export function InfoHint({ label, hint }: {label: string; hint: string}) {
  return <HelpButton className="info" aria-label={"About " + label} hint={hint}><Info/></HelpButton>;
}
