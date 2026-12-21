import { useState, type KeyboardEvent } from "react";
import { cn } from "../../lib/cn";
import { MUSCLE_GROUPS, muscleLabel, type MuscleId } from "../../lib/muscles";

type View = "front" | "back";

type Region = {
  id: MuscleId;
  /** SVG path(s) for the right-hand side of the body (viewBox 0 0 200 420, centre line x = 100) */
  paths: string[];
  /** true = also draw a mirrored copy for the left-hand side */
  mirror: boolean;
};

const FRONT: Region[] = [
  { id: "traps", mirror: true, paths: ["M106 56 L122 64 L124 70 L104 70 Z"] },
  {
    id: "chest",
    mirror: true,
    paths: ["M102 70 C112 66 126 66 136 74 C140 84 134 100 122 104 C112 106 104 102 102 98 Z"],
  },
  {
    id: "shoulders",
    mirror: true,
    paths: ["M122 68 C132 60 152 62 158 76 C162 88 156 98 148 100 C138 98 128 90 122 80 Z"],
  },
  {
    id: "biceps",
    mirror: true,
    paths: ["M146 98 L162 98 C164 112 163 130 160 146 L146 146 C144 130 144 112 146 98 Z"],
  },
  {
    id: "forearms",
    mirror: true,
    paths: ["M146 148 L160 148 C164 168 164 188 160 206 L148 206 C145 188 144 168 146 148 Z"],
  },
  { id: "abs", mirror: false, paths: ["M90 106 L110 106 L111 168 C106 174 94 174 89 168 Z"] },
  {
    id: "obliques",
    mirror: true,
    paths: ["M112 108 L128 106 C134 126 134 150 128 172 L113 170 Z"],
  },
  {
    id: "quads",
    mirror: true,
    paths: ["M102 178 L140 178 C146 210 144 250 136 292 L108 292 C102 250 100 210 102 178 Z"],
  },
  {
    id: "calves",
    mirror: true,
    paths: ["M110 298 L136 298 C138 322 134 356 128 384 L116 384 C110 356 108 322 110 298 Z"],
  },
];

const BACK: Region[] = [
  {
    id: "traps",
    mirror: false,
    paths: ["M100 56 L118 64 C126 70 124 78 116 90 L100 118 L84 90 C76 78 74 70 82 64 Z"],
  },
  {
    id: "lats",
    mirror: true,
    paths: ["M118 90 C132 92 140 104 138 122 C136 142 126 160 114 168 L112 150 L110 126 Z"],
  },
  {
    id: "shoulders",
    mirror: true,
    paths: ["M122 68 C132 60 152 62 158 76 C162 88 156 98 148 100 C138 98 128 90 122 80 Z"],
  },
  {
    id: "triceps",
    mirror: true,
    paths: ["M146 98 L162 98 C164 112 163 130 160 146 L146 146 C144 130 144 112 146 98 Z"],
  },
  {
    id: "forearms",
    mirror: true,
    paths: ["M146 148 L160 148 C164 168 164 188 160 206 L148 206 C145 188 144 168 146 148 Z"],
  },
  { id: "lower_back", mirror: false, paths: ["M89 140 L111 140 L111 176 L89 176 Z"] },
  {
    id: "glutes",
    mirror: true,
    paths: ["M100 178 L138 178 C142 190 142 206 130 214 C118 218 106 214 100 206 Z"],
  },
  {
    id: "hamstrings",
    mirror: true,
    paths: ["M102 220 L140 220 C144 246 142 270 136 292 L108 292 C102 270 100 246 102 220 Z"],
  },
  {
    id: "calves",
    mirror: true,
    paths: ["M108 298 L138 298 C142 322 138 352 130 384 L116 384 C108 352 104 322 108 298 Z"],
  },
];

const VIEWS: Record<View, Region[]> = { front: FRONT, back: BACK };

/** Parts of the body that are not clickable (head, hands, joints...), drawn first, in grey. */
function Silhouette({ view }: { view: View }) {
  return (
    <g className="text-slate-200" fill="currentColor" aria-hidden="true">
      <circle cx="100" cy="30" r="20" />
      <rect x="92" y="46" width="16" height="14" rx="4" />
      {/* pelvis */}
      <path d="M86 166 L114 166 L142 176 L100 192 L58 176 Z" />
      {view === "back" && <rect x="90" y="110" width="20" height="34" />}
      {/* hands, knees, feet: right side then mirrored */}
      {[false, true].map((mirrored) => (
        <g key={String(mirrored)} transform={mirrored ? "translate(200 0) scale(-1 1)" : undefined}>
          <ellipse cx="154" cy="217" rx="7" ry="10" />
          <ellipse cx="122" cy="295" rx="14" ry="7" />
          <ellipse cx="123" cy="396" rx="13" ry="7" />
        </g>
      ))}
    </g>
  );
}

type RegionProps = {
  region: Region;
  selected: boolean;
  highlighted: boolean;
  hovered: boolean;
  onToggle: () => void;
  onHover: (id: MuscleId | null) => void;
};

function RegionShape({ region, selected, highlighted, hovered, onToggle, onHover }: RegionProps) {
  const label = muscleLabel(region.id);

  function onKeyDown(e: KeyboardEvent<SVGGElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggle();
    }
  }

  const shared = { fill: "currentColor", stroke: "#ffffff", strokeWidth: 1.5, strokeLinejoin: "round" as const };

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={selected}
      onClick={onToggle}
      onKeyDown={onKeyDown}
      onMouseEnter={() => onHover(region.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(region.id)}
      onBlur={() => onHover(null)}
      className={cn(
        "cursor-pointer outline-none transition-colors duration-150",
        selected
          ? "text-brand-600"
          : hovered
            ? "text-orange-400"
            : highlighted
              ? "text-orange-300"
              : "text-slate-300",
      )}
    >
      {region.paths.map((d) => (
        <path key={d} d={d} {...shared} />
      ))}
      {region.mirror &&
        region.paths.map((d) => (
          <path key={`${d}-m`} d={d} transform="translate(200 0) scale(-1 1)" {...shared} />
        ))}
    </g>
  );
}

type Props = {
  /** The chosen muscle id, or null/undefined for none */
  selected?: string | null;
  onSelect: (id: string | null) => void;
  /** Muscles to tint softly (for example the ones a class works) */
  highlight?: string[];
  /** Show the list of muscle buttons under the figure (helps keyboard and small screens) */
  showChips?: boolean;
  className?: string;
};

export function MuscleMap({ selected = null, onSelect, highlight = [], showChips = true, className }: Props) {
  const [view, setView] = useState<View>("front");
  const [hovered, setHovered] = useState<MuscleId | null>(null);

  const regions = VIEWS[view];
  const visible = new Set(regions.map((r) => r.id));

  function toggle(id: MuscleId) {
    onSelect(selected === id ? null : id);
  }

  function pickFromChip(id: MuscleId) {
    // Switch to the side of the body where this muscle can be seen
    if (!visible.has(id)) setView(view === "front" ? "back" : "front");
    toggle(id);
  }

  const viewButton = (v: View, text: string) => (
    <button
      type="button"
      onClick={() => setView(v)}
      aria-pressed={view === v}
      className={cn(
        "rounded-md px-3 py-1 text-sm font-medium transition",
        view === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
      )}
    >
      {text}
    </button>
  );

  const caption = hovered
    ? muscleLabel(hovered)
    : selected
      ? `${muscleLabel(selected)} (tap again to clear)`
      : "Tap a muscle";

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-3 flex justify-center">
        <div className="inline-flex gap-1 rounded-lg bg-slate-100 p-1">
          {viewButton("front", "Front")}
          {viewButton("back", "Back")}
        </div>
      </div>

      <svg
        viewBox="0 0 200 420"
        className="mx-auto block h-auto w-full max-w-[15rem]"
        role="group"
        aria-label={`Body map, ${view} view`}
      >
        <Silhouette view={view} />

        {regions.map((region) => (
          <RegionShape
            key={`${view}-${region.id}`}
            region={region}
            selected={selected === region.id}
            highlighted={highlight.includes(region.id)}
            hovered={hovered === region.id}
            onToggle={() => toggle(region.id)}
            onHover={setHovered}
          />
        ))}

        {/* decorative lines */}
        <g stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" pointerEvents="none" fill="none">
          {view === "front" ? (
            <path d="M100 108 V170 M91 124 H109 M91 140 H109 M91 156 H109" />
          ) : (
            <path d="M100 120 V176" />
          )}
        </g>
      </svg>

      <p className="mt-2 text-center text-sm font-medium text-slate-700" aria-live="polite">
        {caption}
      </p>

      {showChips && (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {MUSCLE_GROUPS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => pickFromChip(m.id)}
              aria-pressed={selected === m.id}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-medium transition",
                selected === m.id
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
