// Baixa os dentistas do Brasil no OpenStreetMap e grava dados/dentistas-osm.json.
// Roda toda semana pelo GitHub Actions (.github/workflows/osm.yml) ou à mão: node scripts/atualizar-osm.mjs
import { readFile, writeFile } from "node:fs/promises";

// Uso alternativo: node scripts/atualizar-osm.mjs caminho/para/resposta-overpass.json

const QUERY = '[out:json][timeout:240];area["ISO3166-1"="BR"][admin_level=2]->.br;' +
  '(nwr["amenity"="dentist"](area.br);nwr["healthcare"="dentist"](area.br););out tags center;';
const SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const KEEP = ["name", "name:pt", "brand", "phone", "contact:phone", "contact:whatsapp", "mobile", "contact:mobile",
  "website", "contact:website", "opening_hours", "addr:street", "addr:housenumber", "addr:suburb", "addr:city", "addr:state"];

async function fetchOsm() {
  for (let round = 0; round < 3; round++) {
    for (const url of SERVERS) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "User-Agent": "iadonto-prospec/1.0" },
          body: new URLSearchParams({ data: QUERY }),
        });
        const text = await res.text();
        if (!res.ok || !text.trim().startsWith("{")) throw new Error(`${res.status} ${text.slice(0, 80)}`);
        const json = JSON.parse(text);
        if (!json.elements?.length) throw new Error("vazio: " + (json.remark ?? ""));
        return json.elements;
      } catch (e) {
        console.warn(`falhou ${url}: ${e.message}`);
      }
    }
    await new Promise((r) => setTimeout(r, 30000));
  }
  throw new Error("Nenhum servidor Overpass respondeu");
}

const fromFile = process.argv[2];
const elements = fromFile ? JSON.parse(await readFile(fromFile, "utf8")).elements : await fetchOsm();
const out = elements
  .filter((e) => e.tags?.name)
  .map((e) => {
    const tags = {};
    for (const k of KEEP) if (e.tags[k]) tags[k] = e.tags[k];
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    return { type: e.type, id: e.id, lat: lat && +lat.toFixed(6), lon: lon && +lon.toFixed(6), tags };
  })
  .sort((a, b) => a.id - b.id);

if (out.length < 1000) throw new Error(`Só ${out.length} registros, algo deu errado; não sobrescrevo o arquivo.`);
await writeFile("dados/dentistas-osm.json", JSON.stringify({ atualizado: new Date().toISOString(), fonte: "© OpenStreetMap (ODbL)", elements: out }));
console.log(`${out.length} dentistas gravados`);
