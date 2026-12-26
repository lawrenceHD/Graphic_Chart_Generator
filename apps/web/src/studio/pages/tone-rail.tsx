import { u } from './units';

/** A tone axis: five steps and the brand's place on it. */
export function Rail({
  value,
  ink,
  mark,
}: {
  readonly value: number;
  readonly ink: string;
  readonly mark: string;
}) {
  return (
    <div
      className="relative"
      style={{
        height: u(2.4),
        marginTop: u(0.5),
        marginInline: u(1.1),
        backgroundImage: `linear-gradient(color-mix(in oklch, ${ink} 30%, transparent), color-mix(in oklch, ${ink} 30%, transparent))`,
        backgroundSize: `100% ${u(0.14)}`,
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {[0, 25, 50, 75, 100].map((step) => (
        <span
          key={step}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${String(step)}%`,
            width: u(0.14),
            height: u(1.1),
            background: `color-mix(in oklch, ${ink} 30%, transparent)`,
          }}
        />
      ))}
      <span
        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: `${String(value)}%`, width: u(2.2), height: u(2.2), background: mark }}
      />
    </div>
  );
}
