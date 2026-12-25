import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Keeps the outgoing picture visible while the next one slides in left-to-right. */
export function WodRotatingImage({ src, fallback, alt, className, loading = "eager", fetchPriority = "auto", media }: { src: string; fallback?: string; alt: string; className?: string; loading?: "eager" | "lazy"; fetchPriority?: "high" | "low" | "auto"; media?: string }) {
  const [frame, setFrame] = useState({ current: src, previous: null as string | null, id: 0 });
  useEffect(() => {
    if (media && !window.matchMedia(media).matches) return;
    let active = true;
    const image = new Image();
    image.fetchPriority = fetchPriority;
    const show = () => {
      if (active) setFrame((value) => value.current === image.src || value.current === src ? value : { current: image.src, previous: value.current, id: value.id + 1 });
    };
    image.onload = () => { void image.decode().catch(() => undefined).then(show); };
    image.onerror = () => { if (fallback && image.src !== new URL(fallback, window.location.href).href) image.src = fallback; };
    image.src = src;
    if (image.complete && image.naturalWidth > 0) show();
    return () => { active = false; };
  }, [src, fallback, media, fetchPriority]);
  const onError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    if (fallback && image.dataset.fallback !== "1") { image.dataset.fallback = "1"; image.src = fallback; }
  };
  return <span data-wod-photo className={cn("absolute inset-0 block overflow-hidden", className)}>
    {frame.previous ? <picture>
      {media && <source media={media} srcSet={frame.previous} />}
      <img src={media ? "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" : frame.previous} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
    </picture> : null}
    <picture>
      {media && <source media={media} srcSet={frame.current} />}
      <img key={frame.id} src={media ? "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" : frame.current} onError={onError} alt={alt} width={800} height={400} loading={loading} fetchPriority={fetchPriority} decoding="async" className={cn("absolute inset-0 h-full w-full object-cover", frame.previous && "wod-photo-slide")} />
    </picture>
  </span>;
}