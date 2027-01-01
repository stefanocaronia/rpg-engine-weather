// What the real weather asks of Open-Meteo (https://open-meteo.com), free for non-commercial use and without a key: where a town is, once, and its weather now.
// Each request goes once, with the package's name alone; nothing of the player or of the campaign goes with it but the town.

/** A town found by its name, and where it is, in degrees. */
export interface Town
{
    name: string;
    lat: number;
    lon: number;
}

/** The weather of a moment: the code of its sky, °C, km/h, where the wind comes from in degrees; whether it is day there; today's and tomorrow's lowest and highest. */
export interface Observed
{
    /** The town's own hour it was taken at, as 21:15, and its month, from 1. */
    hour: string;
    month: number;
    code: number;
    temperature: number;
    wind: number;
    gusts: number;
    from: number;
    day: boolean;
    today: [number, number];
    tomorrow: { code: number; low: number; high: number; };
}

const placeAddress = "https://geocoding-api.open-meteo.com/v1/search";
const weatherAddress = "https://api.open-meteo.com/v1/forecast";

// How long an answer is waited for, in ms: the game goes on without it.
const longestWait = 6000;

/**
 * The town a name gives, the largest by it; after a comma, its country or region in the language given, as Paris, Texas. Undefined when there is none; it throws
 * when the service does not answer.
 */
export async function findTown(written: string, language = "en"): Promise<Town | undefined>
{
    const [name = "", ...within] = written.split(",").map((part) => part.trim()).filter((part) => part !== "");

    if (name.length < 2) {
        return undefined;
    }

    const answer = await asked(placeAddress, { name, count: "20", language: language.split("-")[0]!, format: "json" }) as { results?: unknown; };
    const found = (Array.isArray(answer.results) ? answer.results : []) as Record<string, unknown>[];
    const isWithin = (town: Record<string, unknown>): boolean => within.every((part) => ["country", "country_code", "admin1", "admin2", "admin3"].some((key) => plain(town[key]) === plain(part)));
    const town = found.find((one) => isWithin(one) && isNumber(one.latitude) && isNumber(one.longitude));
    return town === undefined ? undefined : { name: typeof town.name === "string" ? town.name : name, lat: town.latitude as number, lon: town.longitude as number };
}

/** The weather now at a place; it throws, saying why, when the service does not answer or its answer does not read. */
export async function weatherAt({ lat, lon }: { lat: number; lon: number; }): Promise<Observed>
{
    const answer = await asked(weatherAddress, {
        // Two decimals are a kilometre or so, all the weather of a town needs.
        latitude: lat.toFixed(2),
        longitude: lon.toFixed(2),
        current: "temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,is_day",
        daily: "temperature_2m_min,temperature_2m_max,weather_code",
        forecast_days: "2",
        timezone: "auto",
    }) as { current?: Record<string, unknown>; daily?: Record<string, unknown>; };
    const now = answer.current ?? {};
    const daily = (key: string, day: number): unknown => (Array.isArray(answer.daily?.[key]) ? (answer.daily[key] as unknown[])[day] : undefined);
    const [, month, hour] = /^\d{4}-(\d{2})-\d{2}T(\d{2}:\d{2})/.exec(String(now.time ?? "")) ?? [];
    const numbers = [
        now.weather_code,
        now.temperature_2m,
        now.wind_speed_10m,
        now.wind_gusts_10m,
        now.wind_direction_10m,
        now.is_day,
        ...[0, 1].flatMap((day) => [daily("temperature_2m_min", day), daily("temperature_2m_max", day)]),
        daily("weather_code", 1),
    ];

    if (hour === undefined || !numbers.every(isNumber)) {
        throw new Error("its answer does not read");
    }

    const [code, temperature, wind, gusts, from, day, low, high, nextLow, nextHigh, nextCode] = numbers.map((value) => Math.round(value as number)) as [number, number, number, number, number, number, number, number, number, number, number];
    return { hour, month: Number(month), code, temperature, wind, gusts, from, day: day === 1, today: [low, high], tomorrow: { code: nextCode, low: nextLow, high: nextHigh } };
}

async function asked(address: string, parameters: Record<string, string>): Promise<unknown>
{
    const response = await fetch(`${address}?${new URLSearchParams(parameters).toString()}`, {
        headers: { accept: "application/json", "user-agent": "rpg-engine-weather (+https://github.com/stefanocaronia/rpg-engine-weather)" },
        signal: AbortSignal.timeout(longestWait),
    });

    if (!response.ok) {
        throw new Error(`it answered ${response.status}`);
    }

    return await response.json();
}

function isNumber(value: unknown): value is number
{
    return typeof value === "number" && Number.isFinite(value);
}

/** A name as names are compared: case and accents aside. */
function plain(value: unknown): string
{
    return String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}
