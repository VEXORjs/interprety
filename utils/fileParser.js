import { StatusCodes } from "http-status-codes";
import { AppError } from "./problemDetails.js";

const REQUIRED_COLUMNS = ["name", "description", "price", "weight", "category"];

function detectCsvDelimiter(headerLine) {
    let commas = 0;
    let semicolons = 0;
    let inQuotes = false;

    for (const ch of headerLine) {
        if (ch === '"') inQuotes = !inQuotes;
        else if (!inQuotes && ch === ",") commas++;
        else if (!inQuotes && ch === ";") semicolons++;
    }

    return semicolons > commas ? ";" : ",";
}

function parseCsvRows(text) {
    const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
    if (normalized.trim().length === 0) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "Bad Request",
            "Przesłany plik CSV jest pusty."
        );
    }

    const firstLine = normalized.split("\n")[0];
    const delimiter = detectCsvDelimiter(firstLine);

    const rows = [];
    let currentRow = [];
    let currentField = "";
    let inQuotes = false;

    for (let i = 0; i < normalized.length; i++) {
        const ch = normalized[i];
        const next = normalized[i + 1];

        if (inQuotes) {
            if (ch === '"' && next === '"') {
                currentField += '"';
                i++;
            } else if (ch === '"') {
                inQuotes = false;
            } else {
                currentField += ch;
            }
        } else {
            if (ch === '"') {
                inQuotes = true;
            } else if (ch === delimiter) {
                currentRow.push(currentField);
                currentField = "";
            } else if (ch === "\n") {
                currentRow.push(currentField);
                rows.push(currentRow);
                currentRow = [];
                currentField = "";
            } else {
                currentField += ch;
            }
        }
    }

    if (inQuotes) {
        throw new AppError(
            StatusCodes.BAD_REQUEST,
            "Bad Request",
            "Nieprawidłowa składnia pliku CSV (niedomknięty cudzysłów)."
        );
    }

    if (currentField.length > 0 || currentRow.length > 0) {
        currentRow.push(currentField);
        rows.push(currentRow);
    }

    // Odfiltrowanie całkowicie pustych linii (np. na końcu pliku)
    return rows.filter((row) => !(row.length === 1 && row[0].trim() === ""));
}

function parseNumericField(rawValue) {
    if (typeof rawValue !== "string") return rawValue;
    const trimmed = rawValue.trim();
    if (trimmed === "") return undefined;
    const parsed = Number(trimmed);
    return Number.isNaN(parsed) ? trimmed : parsed;
}

export function parseCsvProducts(csvText) {
    const rows = parseCsvRows(csvText);

    if (rows.length < 2) {
        throw new AppError(
            StatusCodes.UNPROCESSABLE_ENTITY,
            "Unprocessable Content",
            "Plik CSV musi zawierać wiersz nagłówków oraz co najmniej jeden wiersz danych."
        );
    }

    const headers = rows[0].map((h) => h.trim().toLowerCase());
    const missingColumns = REQUIRED_COLUMNS.filter((col) => !headers.includes(col));

    if (missingColumns.length > 0) {
        throw new AppError(
            StatusCodes.UNPROCESSABLE_ENTITY,
            "Unprocessable Content",
            "Brak wymaganych kolumn w nagłówku pliku CSV.",
            {
                headers: `Brakujące kolumny: ${missingColumns.join(", ")}`,
            }
        );
    }

    const items = [];
    for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row.length !== headers.length) {
            throw new AppError(
                StatusCodes.UNPROCESSABLE_ENTITY,
                "Unprocessable Content",
                `Nieprawidłowa liczba kolumn w wierszu ${i + 1} pliku CSV (oczekiwano ${headers.length}, otrzymano ${row.length}).`
            );
        }

        const record = {};
        headers.forEach((header, idx) => {
            record[header] = row[idx];
        });

        items.push({
            name: record.name,
            description: record.description,
            price: parseNumericField(record.price),
            weight: parseNumericField(record.weight),
            category: record.category,
        });
    }

    return items;
}

export function parseJsonProducts(jsonInput) {
    let parsed = jsonInput;

    if (typeof jsonInput === "string") {
        const cleanText = jsonInput.replace(/^\uFEFF/, "").trim();
        if (!cleanText) {
            throw new AppError(
                StatusCodes.BAD_REQUEST,
                "Bad Request",
                "Przesłany plik JSON jest pusty."
            );
        }
        try {
            parsed = JSON.parse(cleanText);
        } catch {
            throw new AppError(
                StatusCodes.BAD_REQUEST,
                "Bad Request",
                "Nieprawidłowa składnia pliku JSON."
            );
        }
    }

    const items = Array.isArray(parsed) ? parsed : parsed?.products;

    if (!Array.isArray(items) || items.length === 0) {
        throw new AppError(
            StatusCodes.UNPROCESSABLE_ENTITY,
            "Unprocessable Content",
            "Dane JSON muszą zawierać niepustą tablicę produktów."
        );
    }

    return items;
}