export function FieldError({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-2 flex items-start gap-2 font-semibold">
      <svg viewBox="0 0 20 20" className="mt-1 size-5 shrink-0" aria-hidden="true">
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path d="M10 4.500v7M10 13.800v1.800" stroke="#fff" strokeWidth="2.200" />
      </svg>
      {children}
    </p>
  );
}
