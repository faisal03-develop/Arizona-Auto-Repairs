type Props = {
  name: string;
  widths: number[];
  ratio: [number, number];
  sizes?: string;
  alt?: string;
  lazy?: boolean;
  priority?: boolean;
  className?: string;
};

/** A picture from public/paint, in the two formats pack.mjs writes. */
export function Pic({ name, widths, ratio, sizes, alt = "", lazy = false, priority, className }: Props) {
  const set = (type: string) => widths.map((w) => `/paint/${name}-${w}.${type} ${w}w`).join(", ");
  const w = widths[0];
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        src={`/paint/${name}-${w}.webp`}
        srcSet={set("webp")}
        sizes={sizes}
        width={w}
        height={Math.round((w * ratio[1]) / ratio[0])}
        alt={alt}
        loading={lazy ? "lazy" : undefined}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        draggable={false}
        className={className}
      />
    </picture>
  );
}
