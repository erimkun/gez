# Data Cleaning Scripts

## `clean-yemek.js`

Normalizes the raw Google Maps extractor output (`3.json`) into the streamlined schema used under `public/data` and writes the result to `public/data/yemek.json` by default.

### Usage

```powershell
node scripts/clean-yemek.js --input "C:\\path\\to\\TemizlenmemişData\\Google Maps Extractor\\3.json"
```

Optional flags:

- `--output <path>` – write to a different file (defaults to `public/data/yemek.json`).
- `--help` – print usage information.

The script reports how many records were processed, kept, or dropped (e.g., entries missing coordinates are skipped).

After running, the cleaned dataset lives at the chosen output path and mirrors the structure of `eglence.json` / `kultur-sanat.json` (fields such as `id`, `name`, `category`, `address`, `coordinates`, `images`, `rating`, `reviews_count`, and optional extras when available).
