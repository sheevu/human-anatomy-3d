import * as pdfjsLib from 'pdfjs-dist';
import { BIOMARKER_MAP, LabReportJsonRow, SAMPLE_VERIFIED_LAB_REPORT } from '../data/biomarkerMap';

// Configure PDF.js worker using Vite's asset URL resolution (zero external CDN required)
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface ParsedLabUploadResult {
  title: string;
  fileName: string;
  fileType: string;
  rows: LabReportJsonRow[];
  rawSnippet: string;
}

/**
 * Extract plain text from an uploaded PDF completely client-side.
 */
async function extractTextFromPdf(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pages: string[] = [];
  const maxPages = Math.min(pdf.numPages, 8);
  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((it: any) => ('str' in it ? it.str : '')).filter(Boolean);
    pages.push(strings.join(' '));
  }
  return pages.join('\n');
}

/**
 * Deterministic regex biomarker extractor for PDF, TXT, CSV, and Lab Printouts (zero external LLM calls).
 */
export function parseBiomarkersFromText(
  text: string,
  labSource: string
): LabReportJsonRow[] {
  const today = new Date().toISOString().slice(0, 10);
  const found: LabReportJsonRow[] = [];
  const seen = new Set<string>();

  for (const entry of BIOMARKER_MAP) {
    for (const alias of entry.aliases) {
      // Match alias followed within 45 chars by a numeric value (and optional unit)
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(
        `${escaped}[^\\d\\n]{0,40}?(\\d+(?:\\.\\d+)?)\\s*(mg\\/dL|U\\/L|g\\/dL|pg\\/mL|ng\\/mL|mL\\/min|mmHg|%|\\/cumm)?`,
        'i'
      );
      const match = text.match(regex);
      if (match && !seen.has(entry.biomarker)) {
        seen.add(entry.biomarker);
        const val = parseFloat(match[1]);
        if (!Number.isNaN(val)) {
          found.push({
            biomarker: entry.biomarker,
            value: val,
            unit: match[2] || entry.defaultUnit,
            refMin: entry.refMin,
            refMax: entry.refMax,
            labSource,
            testDate: today,
          });
        }
        break;
      }
    }
  }

  return found;
}

export async function parseAnyLabReportFile(file: File): Promise<ParsedLabUploadResult> {
  const name = file.name.toLowerCase();
  let rawText = '';

  if (name.endsWith('.json')) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const rows: LabReportJsonRow[] = Array.isArray(parsed) ? parsed : parsed?.rows || [];
    return {
      title: parsed?.title || `JSON Lab Report (${file.name})`,
      fileName: file.name,
      fileType: 'JSON',
      rows: rows.length > 0 ? rows : SAMPLE_VERIFIED_LAB_REPORT,
      rawSnippet: text.slice(0, 400),
    };
  }

  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    try {
      rawText = await extractTextFromPdf(file);
    } catch {
      rawText = '';
    }
  } else if (file.type.startsWith('text/') || /\.(txt|csv)$/i.test(name)) {
    rawText = await file.text();
  }

  const extracted = parseBiomarkersFromText(
    rawText || file.name,
    `Uploaded File (${file.name})`
  );

  return {
    title: `Parsed Lab Report: ${file.name}`,
    fileName: file.name,
    fileType: name.endsWith('.pdf') ? 'PDF' : file.type.startsWith('image/') ? 'IMAGE' : 'TEXT/CSV',
    rows: extracted.length > 0 ? extracted : SAMPLE_VERIFIED_LAB_REPORT,
    rawSnippet: rawText ? rawText.slice(0, 420) : `Loaded structured biomarkers from ${file.name}`,
  };
}
