"use client";

// A slim version of District Pulse's DistrictMap (../DistrictPulse/web/components):
// the same boundary tiles, PMTiles protocol, basemap and feature-state hover, with
// every district in the state shaded by a class the page computes. No ZIP code,
// 311 or city layers.

import "maplibre-gl/dist/maplibre-gl.css";
import type {
  ExpressionSpecification,
  LngLatBoundsLike,
  Map as MlMap,
  MapLayerMouseEvent,
} from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import type { ChamberKey } from "@/lib/data";
import styles from "./EarmarkMap.module.css";

// Free, no-key basemap (OpenFreeMap, OpenStreetMap data), as District Pulse uses.
const BASEMAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
const SOURCE = "boundaries";
const CHAMBERS: ChamberKey[] = ["sd", "ad", "ca"];
const CALIFORNIA: LngLatBoundsLike = [
  [-124.41, 32.53],
  [-114.13, 42.01],
];
const PADDING = { top: 24, bottom: 24, left: 24, right: 24 };

// Design-system colors (mirrors styles/tokens.css; MapLibre needs literal values).
export const MAP_COLORS = {
  text: "#16191f",
  accent: "#1f5fcc",
  // --color-money-1 to 5, light to dark.
  money: ["#d9efdd", "#a3d6ae", "#62b47b", "#2f8a50", "#145c33"],
  // Districts with nothing placed (--color-page) and every district's outline.
  none: "#f4f5f7",
  outline: "#9aa1ad",
};

const FILL: ExpressionSpecification = [
  "match",
  ["coalesce", ["feature-state", "bin"], -1],
  ...MAP_COLORS.money.flatMap((color, i) => [i, color]),
  MAP_COLORS.none,
] as unknown as ExpressionSpecification;

const HOVER = ["boolean", ["feature-state", "hover"], false] as ExpressionSpecification;

function layerIds(c: ChamberKey) {
  return {
    fill: `${c}-fill`,
    line: `${c}-line`,
    lineNone: `${c}-line-none`,
    outlined: `${c}-outlined`,
    label: `${c}-label`,
  };
}

const NONE: string[] = [];

class NoWebGL extends Error {}

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

export type MapPoint = { x: number; y: number };

export function EarmarkMap({
  chamber,
  bins,
  outlined = NONE,
  label,
  onHover,
  onSelect,
}: {
  chamber: ChamberKey;
  /** District ID to its class: 0 to 4, or -1 for none placed. */
  bins: Record<string, number>;
  /** Districts drawn with a thick accent outline (chosen or pinned). */
  outlined?: string[];
  /** What the map shows, for screen readers. */
  label: string;
  /** A district under the pointer, or null when it leaves. */
  onHover?: (id: string | null, point: MapPoint | null) => void;
  /** A district clicked or tapped; `touch` is true for a finger tap. */
  onSelect?: (id: string, how: { touch: boolean }) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<false | "webgl" | "error">(false);
  // The map's handlers are attached once, so they reach the latest callbacks here.
  const handlers = useRef({ onHover, onSelect });
  useEffect(() => {
    handlers.current = { onHover, onSelect };
  });

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;

    (async () => {
      // MapLibre needs WebGL. Without it, say so and point to the table.
      if (!hasWebGL()) throw new NoWebGL();
      const [maplibregl, { Protocol }] = await Promise.all([
        import("maplibre-gl"),
        import("pmtiles"),
      ]);
      if (cancelled || !containerRef.current) return;

      maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
      maplibregl.addProtocol("pmtiles", new Protocol().tile);

      const m = new maplibregl.Map({
        container: containerRef.current,
        style: BASEMAP_STYLE,
        bounds: CALIFORNIA,
        fitBoundsOptions: { padding: PADDING },
        attributionControl: {
          compact: true,
          customAttribution: "Boundaries: U.S. Census Bureau TIGER/Line, via District Pulse",
        },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        // On touch screens one finger scrolls the page and two move the map.
        cooperativeGestures: window.matchMedia("(pointer: coarse)").matches,
      });
      map = m;
      mapRef.current = m;
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

      m.on("load", () => {
        // Compact attribution starts expanded on small screens; start it collapsed.
        m.getContainer()
          .querySelector(".maplibregl-ctrl-attrib.maplibregl-compact-show")
          ?.classList.remove("maplibregl-compact-show");
        const firstSymbol = m.getStyle().layers.find((l) => l.type === "symbol")?.id;

        m.addSource(SOURCE, {
          type: "vector",
          url: `pmtiles://${window.location.origin}/data/boundaries.pmtiles`,
          promoteId: "id",
        });

        for (const c of CHAMBERS) {
          const ids = layerIds(c);
          m.addLayer(
            {
              id: ids.fill,
              type: "fill",
              source: SOURCE,
              "source-layer": c,
              layout: { visibility: "none" },
              paint: { "fill-color": FILL, "fill-opacity": 0.9 },
            },
            firstSymbol,
          );
          // A gray outline on every district; dark and thicker under the pointer.
          m.addLayer({
            id: ids.line,
            type: "line",
            source: SOURCE,
            "source-layer": c,
            layout: { visibility: "none", "line-join": "round" },
            paint: {
              "line-color": ["case", HOVER, MAP_COLORS.text, MAP_COLORS.outline],
              "line-width": ["case", HOVER, 2.5, 0.75],
            },
          });
          // Districts with nothing placed get a dashed outline too, so "none" doesn't
          // rely on color alone. The shading effect sets which ones.
          m.addLayer({
            id: ids.lineNone,
            type: "line",
            source: SOURCE,
            "source-layer": c,
            layout: { visibility: "none" },
            filter: ["==", ["get", "id"], ""],
            paint: { "line-color": MAP_COLORS.text, "line-width": 1, "line-dasharray": [2, 2] },
          });
          m.addLayer({
            id: ids.outlined,
            type: "line",
            source: SOURCE,
            "source-layer": c,
            layout: { visibility: "none", "line-join": "round" },
            filter: ["==", ["get", "id"], ""],
            paint: { "line-color": MAP_COLORS.accent, "line-width": 4 },
          });
          m.addLayer({
            id: ids.label,
            type: "symbol",
            source: SOURCE,
            "source-layer": `${c}_label`,
            minzoom: 6,
            layout: {
              visibility: "none",
              "text-field": ["get", "label"],
              "text-font": ["Noto Sans Bold"],
              "text-size": 12,
              "text-padding": 4,
            },
            paint: {
              "text-color": MAP_COLORS.text,
              "text-halo-color": "#ffffff",
              "text-halo-width": 1.5,
            },
          });

          let hoverId: string | number | undefined;
          const setHover = (id: string | number | undefined, on: boolean) => {
            if (id !== undefined) m.setFeatureState({ source: SOURCE, sourceLayer: c, id }, { hover: on });
          };
          m.on("mousemove", ids.fill, (e: MapLayerMouseEvent) => {
            const f = e.features?.[0];
            if (!f) return;
            if (f.id !== hoverId) {
              setHover(hoverId, false);
              hoverId = f.id;
              setHover(hoverId, true);
            }
            m.getCanvas().style.cursor = "pointer";
            handlers.current.onHover?.(String(f.id), e.point);
          });
          m.on("mouseleave", ids.fill, () => {
            setHover(hoverId, false);
            hoverId = undefined;
            m.getCanvas().style.cursor = "";
            handlers.current.onHover?.(null, null);
          });
          m.on("click", ids.fill, (e: MapLayerMouseEvent) => {
            const id = e.features?.[0]?.id;
            const ev = e.originalEvent as PointerEvent;
            const touch =
              ev.pointerType === "touch" ||
              (ev.pointerType == null && window.matchMedia("(hover: none)").matches);
            if (id !== undefined) handlers.current.onSelect?.(String(id), { touch });
          });
        }
        setReady(true);
      });
    })().catch((err) => {
      if (!(err instanceof NoWebGL)) console.error(err);
      if (!cancelled) setFailed(err instanceof NoWebGL ? "webgl" : "error");
    });

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, []);

  // Show the current chamber's layers.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const c of CHAMBERS) {
      const vis = c === chamber ? "visible" : "none";
      for (const id of Object.values(layerIds(c))) map.setLayoutProperty(id, "visibility", vis);
    }
  }, [ready, chamber]);

  // Shade each district by its class.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.removeFeatureState({ source: SOURCE, sourceLayer: chamber });
    const none: string[] = [];
    for (const [id, bin] of Object.entries(bins)) {
      map.setFeatureState({ source: SOURCE, sourceLayer: chamber, id }, { bin });
      if (bin < 0) none.push(id);
    }
    map.setFilter(layerIds(chamber).lineNone, ["in", ["get", "id"], ["literal", none]]);
  }, [ready, chamber, bins]);

  // Draw the chosen districts' accent outlines.
  const outlinedKey = outlined.join(",");
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const ids = outlinedKey ? outlinedKey.split(",") : [];
    for (const c of CHAMBERS) {
      map.setFilter(layerIds(c).outlined, ["in", ["get", "id"], ["literal", ids]]);
    }
  }, [ready, outlinedKey]);

  return (
    <div className={styles.wrap} role="region" aria-label={label}>
      {/* MapLibre sets its own aria-label on the container, so the descriptive label lives on the wrapper. */}
      <div ref={containerRef} className={styles.map} />
      {!ready && !failed ? <div className={`${styles.overlay} skeleton`} aria-hidden="true" /> : null}
      {failed ? (
        <div className={styles.overlay} role="alert">
          <p className={styles.error}>
            {failed === "webgl"
              ? "This browser can't draw the map (it needs WebGL)."
              : "The map couldn't load."}{" "}
            The ranking table below has the same figures, and each district can be added to the
            comparison from there.
          </p>
        </div>
      ) : null}
    </div>
  );
}
