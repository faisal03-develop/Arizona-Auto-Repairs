/** Phone numbers, times and codes keep their own left-to-right order inside Arabic. */
export function Ltr({ children }: { children: React.ReactNode }) {
  return <bdi dir="ltr">{children}</bdi>;
}
/** Wraps every number, time and code in a sentence. */
export function Text({ children }: { children: string }) {
  return children.split(/(896V\+FXW|\+?\d[\d:]*(?:\.\d+)?)/).map((part, i) => (i % 2 ? <Ltr key={i}>{part}</Ltr> : part));
}
