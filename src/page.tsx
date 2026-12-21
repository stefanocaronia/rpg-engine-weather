// The weather's code in the dashboard's page (D-510): the sky of the chip in the top, and the picture of the day's sky in the Scene's card. Drawn with the
// page's tokens in style objects (the page's security keeps out <style>), without words: the sky, the temperature and the notes stay the page's, in the
// lead's words and the card's facts. Nothing loops: a sky is not waiting for the player.
import type { CSSProperties } from "preact";
import { useState } from "preact/hooks";
import type { FigureProps, PageModule } from "rpg-engine/page";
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
 * The picture of the day's sky, by day or by night, in its season or its zone, as the weather's data names it from the package's images; the morning's fog
 * a veil over it, thicker from the ground up. Until it comes, or if it does not, the dark of a picture's veil in its place.
 */
function TodayFigure({ data, image }: FigureProps)
{
    const sky = data as Sky;
    const [failed, setFailed] = useState<string | undefined>(undefined);
    const shown = failed !== sky.picture;
    return (
        <div aria-hidden="true" style={frame}>
            {shown && <img src={image(sky.picture)} alt="" decoding="async" onError={() => setFailed(sky.picture)} style={picture} />}
            {sky.fog !== null && <div style={fogOf(sky.fog === "heavy")} />}
            <div style={ring} />
        </div>
    );
}

const page: PageModule = { figures: { sky: SkyFigure, today: TodayFigure } };

export default page;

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

/** The morning's fog over the picture: a pale veil from the ground up, heavier when the fog is. */
function fogOf(heavy: boolean): CSSProperties
{
    const [low, high] = heavy ? [78, 42] : [52, 12];
    const mist = (share: number): string => `color-mix(in srgb, var(--on-veil-muted) ${share}%, transparent)`;
    return { position: "absolute", inset: 0, background: `linear-gradient(to top, ${mist(low)}, ${mist(high)})` };
}
