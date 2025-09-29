#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";

const DEFAULT_OUTPUT = "public/data/yemek.json";

function parseArgs(argv) {
  const args = { input: null, output: DEFAULT_OUTPUT };
  const tokens = [...argv];

  while (tokens.length > 0) {
    const token = tokens.shift();
    switch (token) {
      case "--input":
      case "-i": {
        const value = tokens.shift();
        if (!value) {
          throw new Error("Missing value for --input");
        }
        args.input = value;
        break;
      }
      case "--output":
      case "-o": {
        const value = tokens.shift();
        if (!value) {
          throw new Error("Missing value for --output");
        }
        args.output = value;
        break;
      }
      case "--help":
      case "-h": {
        args.help = true;
        break;
      }
      default: {
        if (!args.input) {
          args.input = token;
        } else if (!args.output || args.output === DEFAULT_OUTPUT) {
          args.output = token;
        } else {
          throw new Error(`Unexpected argument: ${token}`);
        }
        break;
      }
    }
  }

  return args;
}

function sanitizeText(value) {
  if (value === null || value === undefined) return undefined;
  const trimmed = String(value).trim();
  if (!trimmed || trimmed.toLowerCase() === "null") return undefined;
  return trimmed;
}

function sanitizeUrl(value) {
  const text = sanitizeText(value);
  if (!text) return undefined;
  if (!/^https?:\/\//i.test(text) && !text.startsWith("www.")) return text;
  return text;
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function toInteger(value) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? number : undefined;
}

function extractCoordinates(rawCoordinates) {
  if (!rawCoordinates) return undefined;

  let lat;
  let lng;

  if (Array.isArray(rawCoordinates) && rawCoordinates.length >= 2) {
    lat = toNumber(rawCoordinates[0]);
    lng = toNumber(rawCoordinates[1]);
  } else if (typeof rawCoordinates === "object") {
    lat = toNumber(rawCoordinates.latitude ?? rawCoordinates.lat);
    lng = toNumber(rawCoordinates.longitude ?? rawCoordinates.lng ?? rawCoordinates.lon);
  }

  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return [lat, lng];
  }

  return undefined;
}

function extractImages(entry) {
  const urls = new Set();

  const addIfValid = (candidate) => {
    const url = sanitizeText(candidate);
    if (url && /^https?:/i.test(url)) {
      urls.add(url);
    }
  };

  addIfValid(entry.featured_image);

  if (Array.isArray(entry.images)) {
    for (const item of entry.images) {
      if (!item) continue;
      if (typeof item === "string") {
        addIfValid(item);
      } else if (typeof item === "object" && item !== null) {
        addIfValid(item.link ?? item.url);
      }
    }
  }

  return urls.size > 0 ? Array.from(urls) : undefined;
}

const DAY_SEPARATORS = /[,;\/]+/;

function extractClosedOn(rawClosedOn) {
  if (!rawClosedOn) return undefined;
  if (Array.isArray(rawClosedOn)) {
    const cleaned = rawClosedOn.map(sanitizeText).filter(Boolean);
    return cleaned.length ? cleaned : undefined;
  }

  const text = sanitizeText(rawClosedOn);
  if (!text) return undefined;

  if (/open/i.test(text)) return undefined;

  const parts = text.split(DAY_SEPARATORS).map(sanitizeText).filter(Boolean);
  return parts.length ? parts : undefined;
}

function pruneEmpty(record) {
  return Object.fromEntries(
    Object.entries(record).filter(([_, value]) => {
      if (value === undefined || value === null) return false;
      if (Array.isArray(value)) return value.length > 0;
      return true;
    })
  );
}

function cleanEntry(entry) {
  if (!entry || (!entry.place_id && !entry.id) || !entry.name) {
    return null;
  }

  const coordinates = extractCoordinates(entry.coordinates);
  if (!coordinates) {
    return null;
  }

  const record = {
    id: sanitizeText(entry.place_id ?? entry.id),
    name: sanitizeText(entry.name),
    description: sanitizeText(entry.description),
    category: sanitizeText(entry.main_category ?? entry.categories?.[0]),
    address: sanitizeText(entry.address ?? entry.formatted_address),
    coordinates,
    phone: sanitizeText(entry.phone ?? entry.formatted_phone_number),
    website: sanitizeUrl(entry.website ?? entry.order_link ?? entry.link),
    workday_timing: sanitizeText(entry.workday_timing),
    closed_on: extractClosedOn(entry.closed_on),
    images: extractImages(entry),
    rating: toNumber(entry.rating ?? entry.star_rating),
    reviews_count: toInteger(entry.reviews ?? entry.reviews_count ?? entry.user_ratings_total)
  };

  return pruneEmpty(record);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || !args.input) {
    console.log(`Usage: node scripts/clean-yemek.js --input <raw-json-path> [--output <output-path>]\n\nDefaults:\n  --output ${DEFAULT_OUTPUT}`);
    process.exit(args.help ? 0 : 1);
  }

  const inputPath = resolve(process.cwd(), args.input);
  const outputPath = resolve(process.cwd(), args.output ?? DEFAULT_OUTPUT);

  const rawContent = await readFile(inputPath, "utf-8");
  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch (error) {
    throw new Error(`Input file does not contain valid JSON: ${error.message}`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Expected the input JSON to be an array of places.");
  }

  const cleaned = parsed
    .map((entry) => {
      try {
        return cleanEntry(entry);
      } catch (error) {
        console.warn(`Skipping entry due to error: ${error.message}`);
        return null;
      }
    })
    .filter(Boolean);

  cleaned.sort((a, b) => a.name.localeCompare(b.name, "tr"));

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(cleaned, null, 2), "utf-8");

  const droppedCount = parsed.length - cleaned.length;
  console.log(`Processed ${parsed.length} records, kept ${cleaned.length}, dropped ${droppedCount}.`);
  console.log(`Cleaned data written to ${outputPath}`);
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
