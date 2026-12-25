import type { LayerKind, MapTiles } from "@/shared/map/layers";
import styles from "./FilterPanel.module.css";

export interface LayerSwitchesProps {
  readonly tiles: MapTiles;
  readonly visible: ReadonlySet<LayerKind>;
  readonly roads: boolean;
  readonly onToggle: (kind: LayerKind) => void;
  readonly onToggleRoads: () => void;
}

const LAYERS = [
  ["vegetation", "Orman ve maki", styles.vegetationKey],
  ["relief", "Dağlar ve ovalar", styles.reliefKey],
] as const;

/** Harita altlığında gösterilecekler; üretilmemiş katman sunulmaz. */
export function LayerSwitches({
  tiles,
  visible,
  roads,
  onToggle,
  onToggleRoads,
}: LayerSwitchesProps) {
  return (
    <fieldset className={styles.group}>
      <legend>Haritada göster</legend>
      {LAYERS.filter(([kind]) => tiles[kind] !== null).map(([kind, label, key]) => (
        <Switch
          key={kind}
          label={label}
          keyClass={key}
          checked={visible.has(kind)}
          onChange={() => onToggle(kind)}
        />
      ))}
      <Switch
        label="Ana yollar"
        keyClass={styles.roadKey}
        checked={roads}
        onChange={onToggleRoads}
      />
    </fieldset>
  );
}

function Switch({
  label,
  keyClass,
  checked,
  onChange,
}: {
  readonly label: string;
  readonly keyClass: string | undefined;
  readonly checked: boolean;
  readonly onChange: () => void;
}) {
  return (
    <label className={styles.switch}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
      <span aria-hidden="true" className={keyClass} />
    </label>
  );
}
