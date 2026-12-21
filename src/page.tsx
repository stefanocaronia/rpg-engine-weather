// The weather's code in the dashboard's page (D-510): the sky of the chip in the top, and the picture of the day's sky that is the Scene's card's backdrop
// (API 26). Drawn with the page's tokens in style objects (the page's security keeps out <style>), without words: the sky, the temperature and the notes
// stay the page's, written over the picture. Nothing moves: the rain, the snow and the wind stand still, as in a photograph.
import type { CSSProperties, JSX } from "preact";
import { useState } from "preact/hooks";
import type { FigureProps, PageModule } from "rpg-engine/page";
import type { Fall } from "./climate.ts";
import type { Sky } from "./index.ts";

/** The chip's sky: the icon of its kind, or the moon on a clear night, as extension.yaml draws it and the dashboard gives it in the lead, and the morning's fog under it. */
function SkyFigure({ data, part }: FigureProps)
{
    const sky = data as Sky;
    const fogged = sky.fog !== null;
    const icon = part !== undefined && "lead" in part ? part.icon : undefined;
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }}>
            {icon !== undefined && <path d={icon} style={{ ...stroke, ...(fogged ? { opacity: 0.55 } : {}) }} />}
            {fogged && <path d={sky.fog === "heavy" ? "M3 16.5h18 M5 19.5h14 M3 22.5h18" : "M4 19.5h16 M6 22.5h12"} style={{ ...stroke, stroke: "var(--muted)" }} />}
        </svg>
    );
}

/**
 * The picture of the day's sky, by day or by night, in its season or its zone, as the weather's data names it from the package's images; over it the rain
 * or the snow as hard as it falls, with drops on the lens in the rain, the gusts of a sky of wind, and the morning's fog a veil, thicker from the ground up.
 * Until the picture comes, or if it does not, the dark of a picture's veil in its place. As a card's backdrop, the card draws its own edge.
 */
function TodayFigure({ data, image, part }: FigureProps)
{
    const sky = data as Sky;
    const [failed, setFailed] = useState<string | undefined>(undefined);
    const shown = failed !== sky.picture;
    const backdrop = part !== undefined && "lead" in part && part.backdrop === true;
    const falls = sky.fall === null ? null : sky.icon === "snow" ? "snow" : "rain";
    return (
        <div aria-hidden="true" style={frame}>
            {shown && <img src={image(sky.picture)} alt="" decoding="async" onError={() => setFailed(sky.picture)} style={picture} />}
            {falls === "rain" && sky.fall !== null && <Rain fall={sky.fall} windy={sky.windy} />}
            {falls === "snow" && sky.fall !== null && <Snow fall={sky.fall} windy={sky.windy} />}
            {falls === null && sky.windy && <Gusts />}
            {sky.fog !== null && <div style={fogOf(sky.fog === "heavy")} />}
            {!backdrop && <div style={ring} />}
        </div>
    );
}

const page: PageModule = { figures: { sky: SkyFigure, today: TodayFigure } };

export default page;

/** How a fall looks at each strength: per layer, the streaks or flakes in a tile and their size; drops on the lens. */
const rains: Record<Fall, { near: Layer; far: Layer; drops: number; }> = {
    light: { near: { tile: 240, count: 7, size: 14 }, far: { tile: 150, count: 9, size: 8 }, drops: 3 },
    steady: { near: { tile: 220, count: 14, size: 20 }, far: { tile: 140, count: 20, size: 11 }, drops: 6 },
    heavy: { near: { tile: 200, count: 26, size: 28 }, far: { tile: 130, count: 40, size: 15 }, drops: 10 },
};

const snows: Record<Fall, { near: Layer; far: Layer; }> = {
    light: { near: { tile: 220, count: 6, size: 3 }, far: { tile: 140, count: 9, size: 1.6 } },
    steady: { near: { tile: 200, count: 14, size: 3.2 }, far: { tile: 130, count: 20, size: 1.8 } },
    heavy: { near: { tile: 180, count: 26, size: 3.4 }, far: { tile: 120, count: 40, size: 2 } },
};

/** A layer of a fall: a tile of streaks or flakes repeated over the picture. */
interface Layer
{
    tile: number;
    count: number;
    size: number;
}

/** Rain: a far and a near layer of streaks, slanting in the wind, and drops on the lens. */
function Rain({ fall, windy }: { fall: Fall; windy: boolean; })
{
    const { near, far, drops } = rains[fall];
    return (
        <>
            <div style={slanted(windy ? 18 : fall === "heavy" ? 6 : 3)}>
                <Sheet layer={far} seed={7} draw={(x, y, random) => <line x1={x} y1={y} x2={x} y2={y + far.size * (0.7 + random() * 0.6)} style={streak(0.28 + random() * 0.18, 1)} />} />
                <Sheet layer={near} seed={11} draw={(x, y, random) => <line x1={x} y1={y} x2={x} y2={y + near.size * (0.7 + random() * 0.6)} style={streak(0.4 + random() * 0.22, 1.4)} />} />
            </div>
            <Drops count={drops} />
        </>
    );
}

/** Snow: a far and a near layer of flakes, driven aslant by a storm's wind. */
function Snow({ fall, windy }: { fall: Fall; windy: boolean; })
{
    const { near, far } = snows[fall];
    return (
        <div style={slanted(windy ? 32 : 0)}>
            <div style={whole}>
                <Sheet layer={far} seed={5} draw={(x, y, random) => <circle cx={x} cy={y} r={far.size * (0.6 + random() * 0.5)} style={flake(0.5 + random() * 0.25)} />} />
            </div>
            <div style={whole}>
                <Sheet layer={near} seed={3} draw={(x, y, random) => <circle cx={x} cy={y} r={near.size * (0.6 + random() * 0.5)} style={flake(0.7 + random() * 0.25)} />} />
            </div>
        </div>
    );
}

/** A layer of the fall: its tile drawn by a pattern over a sheet a tile taller than the picture, its top a tile above it. */
function Sheet({ layer, seed, draw }: { layer: Layer; seed: number; draw: (x: number, y: number, random: () => number) => JSX.Element; })
{
    const id = `wx-${seed}-${layer.tile}-${layer.count}`;
    const random = seeded(seed);
    // Each within its tile, never across its edge, where the pattern would cut it.
    const marks = Array.from({ length: layer.count }, (_, index) => <g key={index}>{draw(random() * layer.tile, random() * (layer.tile - layer.size * 1.4), random)}</g>);
    return (
        <div style={{ position: "absolute", inset: `-${layer.tile}px 0 0` }}>
            <svg width="100%" height="100%" style={{ display: "block" }}>
                <defs>
                    <pattern id={id} width={layer.tile} height={layer.tile} patternUnits="userSpaceOnUse">{marks}</pattern>
                </defs>
                <rect width="100%" height="100%" fill={`url(#${id})`} />
            </svg>
        </div>
    );
}

/** Drops on the lens: a few beads that bend the picture behind them. */
function Drops({ count }: { count: number; })
{
    const random = seeded(19);
    return (
        <>
            {Array.from({ length: count }, (_, index) => {
                const [size, start, top] = [7 + random() * 10, 4 + random() * 90, 6 + random() * 70];
                // A fourth number each, once a moment of theirs: drawn still, so that each drop stays where it stood.
                random();
                return <div key={index} style={{ ...drop, insetInlineStart: `${start}%`, top: `${top}%`, width: `${size}px`, height: `${size * 1.18}px` }} />;
            })}
        </>
    );
}

/** The wind of a sky without rain or snow: a few long gusts across the picture. */
function Gusts()
{
    const random = seeded(23);
    return (
        <>
            {[18, 34, 52, 70].map((top, index) => {
                const lower = random() * 6;
                // A number each, once a moment of theirs: drawn still, so that each gust keeps the line it had.
                random();
                return (
                    <div key={index} style={{ ...gust, top: `${top + lower}%` }}>
                        <svg width="100%" height="100%" viewBox="0 0 400 24" preserveAspectRatio="none" style={{ display: "block" }}>
                            <path d={`M${40 + random() * 60} 12 q 60 -${4 + random() * 6} 120 0 t 120 0`} style={{ ...streak(0.38, 1.2), fill: "none" }} />
                        </svg>
                    </div>
                );
            })}
        </>
    );
}

/** A layer turned by the wind, wider and taller than the picture so that its corners stay covered. */
function slanted(degrees: number): CSSProperties
{
    return { position: "absolute", inset: "-50%", rotate: `${degrees}deg` };
}

/** A streak of rain or a gust, in the pale of the words over a picture, more or less seen. */
function streak(opacity: number, width: number): CSSProperties
{
    return { stroke: `color-mix(in srgb, var(--on-veil) ${Math.round(opacity * 100)}%, transparent)`, strokeWidth: width, strokeLinecap: "round" };
}

function flake(opacity: number): CSSProperties
{
    return { fill: `color-mix(in srgb, var(--on-veil) ${Math.round(opacity * 100)}%, transparent)` };
}

/** The same numbers each time for the same seed, so that the rain does not jump as the page draws again. */
function seeded(seed: number): () => number
{
    let state = seed * 2654435761 % 4294967296;

    return () => {
        state = (state * 1664525 + 1013904223) % 4294967296;
        return state / 4294967296;
    };
}

const stroke: CSSProperties = { fill: "none", stroke: "var(--accent)", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };

const frame: CSSProperties = {
    position: "relative",
    display: "block",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    borderRadius: "var(--radius-l)",
    background: "var(--veil)",
};

// The card's rule around the picture, over it.
const ring: CSSProperties = { position: "absolute", inset: 0, borderRadius: "inherit", boxShadow: "inset 0 0 0 1px var(--rule)" };

const picture: CSSProperties = { position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", objectFit: "cover" };

// A layer of flakes over the whole picture.
const whole: CSSProperties = { position: "absolute", inset: 0 };

// A gust across the picture, a band of its width, a little faded.
const gust: CSSProperties = { position: "absolute", insetInline: 0, height: "24px", opacity: 0.8 };

// A drop on the lens: the picture behind it bent and lit, a bright rim at its foot, a shade at its top.
const drop: CSSProperties = {
    position: "absolute",
    borderRadius: "50%",
    backdropFilter: "blur(1.5px) brightness(1.18) saturate(1.2)",
    boxShadow: "inset 0 -1.5px 1px color-mix(in srgb, var(--on-veil) 55%, transparent), inset 0 1px 2px color-mix(in srgb, var(--veil) 35%, transparent), 0 1px 2px color-mix(in srgb, var(--veil) 25%, transparent)",
};

/** The morning's fog over the picture: a pale veil from the ground up, heavier when the fog is. */
function fogOf(heavy: boolean): CSSProperties
{
    const [low, high] = heavy ? [78, 42] : [52, 12];
    const mist = (share: number): string => `color-mix(in srgb, var(--on-veil-muted) ${share}%, transparent)`;
    return { position: "absolute", inset: 0, background: `linear-gradient(to top, ${mist(low)}, ${mist(high)})` };
}
