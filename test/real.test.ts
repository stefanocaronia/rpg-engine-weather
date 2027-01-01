// The real weather of a town (weather-source: real town), in a campaign on the player's own clock: what it asks of Open-Meteo, here answered with made-up weather,
// what the master and the dashboard hear of it, and the dice that stand in for it. No test reaches the web.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type TestCampaign, testCampaign } from "rpg-engine/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { codeSkies, skyOf } from "../src/real/index.ts";

const extension = fileURLToPath(new URL("..", import.meta.url));

let testing: TestCampaign;
let asked: URL[];
let weather: Record<string, unknown>;
let towns: Record<string, unknown>[];
let answers: boolean;
// The player's own time.
let time: string;

const ok = (...args: string[]): Promise<string> => testing.ok(...args);

async function campaign(settings: Record<string, unknown> = {}): Promise<void>
{
    testing = await testCampaign({ system: "free", extensions: [extension], settings: { "calendar-start": "1 January 2027", "between-sessions": "real", ...settings } });
    testing.context.now = () => new Date(time);
}

function now(code: number, temperature: number, more: Record<string, unknown> = {}): Record<string, unknown>
{
    return {
        current: { time: "2027-01-01T21:15", weather_code: code, temperature_2m: temperature, wind_speed_10m: 5, wind_gusts_10m: 9, wind_direction_10m: 50, is_day: 0, ...more },
        daily: { temperature_2m_min: [6.8, 4.8], temperature_2m_max: [11.5, 12.1], weather_code: [80, 95] },
    };
}

beforeEach(() => {
    time = "2027-01-01T20:20:00Z";
    asked = [];
    answers = true;
    weather = now(61, 9.8);
    towns = [
        { name: "Paris", latitude: 48.85, longitude: 2.35, country: "France", admin1: "Île-de-France" },
        { name: "Paris", latitude: 33.66, longitude: -95.56, country: "United States", admin1: "Texas" },
    ];
    vi.stubGlobal("fetch", async (address: string) => {
        const url = new URL(address);
        asked.push(url);

        if (!answers) {
            throw new Error("no network");
        }

        return new Response(JSON.stringify(url.host.startsWith("geocoding") ? { results: url.searchParams.get("name") === "Nowhere" ? undefined : towns } : weather));
    });
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("the real weather of a town", () => {
    afterEach(() => testing.close());

    it("is off until the player chooses it: the dice's, and nothing asked of the web", async () => {
        await campaign();
        expect(await ok("config", "weather-source")).toContain("weather-source: dice: the dice give it, each dawn");
        expect(await ok("advance", "--to", "day 1, 21:20")).toContain("Weather: fine, cold rain, -2 to 4 °C.".slice(0, 9));
        expect(asked).toEqual([]);
    });

    it("comes at once as the player chooses it, by its town's name, with tomorrow's, and is told again only once it changes", async () => {
        await campaign({ "weather-town": "Paris, France" });
        await ok("advance", "--to", "day 1, 21:20");
        expect(await ok("config", "weather-source", "real town")).toContain("Weather, the real one of Paris at 21:15: light rain, 10 °C, 7 to 12 today. Tomorrow: a thunderstorm, 5 to 12 °C.");
        expect(asked.map((url) => url.host)).toEqual(["geocoding-api.open-meteo.com", "api.open-meteo.com"]);
        expect([asked[1]?.searchParams.get("latitude"), asked[1]?.searchParams.get("longitude")]).toEqual(["48.85", "2.35"]);
        expect(await ok("weather")).toContain("the real one of Paris");

        // Asked again a quarter of an hour of the player's time later, whatever the game's: the town is known by then.
        await ok("advance", "--by", "5m");
        expect(asked).toHaveLength(2);
        time = "2027-01-01T20:40:00Z";
        expect(await ok("advance", "--by", "15m")).not.toContain("Weather");
        expect(asked).toHaveLength(3);
        time = "2027-01-01T21:00:00Z";
        weather = now(0, 3.6, { wind_speed_10m: 48, wind_gusts_10m: 84 });
        expect(await ok("advance", "--by", "20m")).toContain("clear, 4 °C, 7 to 12 today; strong wind from the north-east, 48 km/h, gusts 84. Tomorrow");
    });

    it("finds the town after its comma, and says when none has its name, the dice standing in", async () => {
        await campaign({ "weather-source": "real town", "weather-town": "Paris, Texas" });
        expect(await ok("advance", "--to", "day 1, 21:20")).toContain("the real one of Paris");
        expect(asked[1]?.searchParams.get("longitude")).toBe("-95.56");
        const lost = await ok("config", "weather-town", "Nowhere");
        expect(lost).toContain("No town has the name weather-town gives");
        expect(lost).toMatch(/Weather: .* °C\./);
        expect(JSON.stringify(await testing.widgets())).toContain("Rolled: no town found by that name");
    });

    it("shows on the dashboard with its town, its hour and whose data they are", async () => {
        await campaign({ "weather-source": "real town", "weather-town": "Paris" });
        weather = now(0, 3.6, { wind_speed_10m: 48, wind_gusts_10m: 84 });
        await ok("advance", "--to", "day 1, 21:20");
        const [chip, card] = (await testing.widgets()).map((widget) => widget.shows);
        expect(chip).toMatchObject({ chip: { text: "{range}", values: { range: { number: 4, unit: "°C" } } }, says: { text: "{town}: {sky}, {range}. Weather data by Open-Meteo.com" } });
        expect(card).toMatchObject({
            data: { sky: "clear", icon: "wind", night: true, windy: true, season: "winter", picture: "winter-clear-night.webp", score: null },
            parts: [{ value: { number: 4 } }, { facts: [{ values: { town: "Paris", hour: "21:15" } }, { text: "Today {range}" }, { text: "Wind {speed}, gusts {gusts}" }] }, {
                credit: expect.stringContaining("Open-Meteo.com"),
                href: "https://open-meteo.com/",
            }],
        });
    });

    it("leaves the dice's weather, said once, while the service does not answer, and comes back when it does", async () => {
        answers = false;
        await campaign({ "weather-source": "real town", "weather-town": "Paris" });
        expect(await ok("advance", "--to", "day 1, 21:20")).toContain("Open-Meteo, which gives the real weather, does not answer");
        expect(asked).toHaveLength(1);
        expect(await ok("advance", "--by", "5m")).not.toContain("Open-Meteo");
        expect(asked).toHaveLength(1);
        expect(JSON.stringify(await testing.widgets())).toContain("Rolled: Open-Meteo does not answer");
        answers = true;
        time = "2027-01-01T20:40:00Z";
        expect(await ok("advance", "--by", "15m")).toContain("the real one of Paris");
        // Silent again: the last answer holds for a few hours, then the dice.
        answers = false;
        time = "2027-01-01T21:40:00Z";
        expect(await ok("advance", "--by", "1h")).not.toContain("does not answer");
        time = "2027-01-02T01:40:00Z";
        expect(await ok("advance", "--by", "4h")).toContain("does not answer");
    });

    it("needs the player's own clock and a town, and says what is missing", async () => {
        await campaign({ "weather-source": "real town", "between-sessions": "stops", "weather-town": "Paris" });
        expect(await ok("advance", "--to", "day 1, 21:20")).toContain("config between-sessions real");
        await testing.close();
        await campaign({ "weather-source": "real town" });
        expect(await ok("advance", "--to", "day 1, 21:20")).toContain("ask the player which, then config weather-town");
        expect(asked).toEqual([]);
    });

    it("gives way to the story's weather until its end, the next dawn when none is given, and comes back by itself", async () => {
        await campaign({ "weather-source": "real town", "weather-town": "Paris" });
        await ok("advance", "--to", "day 1, 21:20");
        expect(await ok("weather-set", "1", "--why", "the druid's storm")).toContain("a snowstorm");
        expect(await ok("weather")).toContain("until day 2, 06:00");
        expect(await ok("advance", "--by", "2h")).not.toContain("Weather");
        expect(JSON.stringify(await testing.widgets())).toContain("a snowstorm");
        time = "2027-01-02T05:30:00Z";
        expect(await ok("advance", "--to", "day 2, 06:30")).toContain("the real one of Paris");
        expect((await testing.run("weather-set", "--fog", "heavy")).output).toContain("give the story's score too");
    });

    it("goes back to the dice when the player chooses them", async () => {
        await campaign({ "weather-source": "real town", "weather-town": "Paris" });
        await ok("advance", "--to", "day 1, 21:20");
        expect(await ok("config", "weather-source", "dice")).toMatch(/Weather: .* °C\./);
        expect(testing.read("extensions/weather/state.yaml")).not.toContain("real");
    });
});

describe("the skies of the real weather", () => {
    it("have their words in Italian, as the rest of what the page shows of them and of the settings", () => {
        const words = [...readFileSync(new URL("../words/it.yaml", import.meta.url), "utf8").matchAll(/^ {2}(?:"([^"]+)"|([^"#].*?)): /gm)].map((match) => match[1] ?? match[2]);
        const source = ["sky.ts", "index.ts"].map((file) => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8")).join("\n");
        const said = [
            "{town}, {hour}",
            "Today {range}",
            "Wind {speed}, gusts {gusts}",
            "{town}: {sky}, {range}. Weather data by Open-Meteo.com",
            "Weather data by Open-Meteo.com (CC BY 4.0), adapted",
            ...[...source.matchAll(/"(Rolled: [^"]+)"/g)].map((match) => match[1]!),
        ];
        expect(said).toHaveLength(9);
        expect([...codeSkies, ...said, "weather-source", "weather-town", "real town"].filter((phrase) => !words.includes(phrase))).toEqual([]);
    });

    it("read a code the list lacks as overcast", () => {
        expect([skyOf(4).sky, skyOf(95).icon]).toEqual(["overcast", "storm"]);
    });
});
