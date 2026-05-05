import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
// Use pdfjs-dist directly — pdf-parse v2 has broken getPageText()
const pdfjs = require('pdfjs-dist/legacy/build/pdf.mjs');
import mammoth from 'mammoth';
import Tesseract from 'tesseract.js';

/**
 * DocumentParser — Handles PDF, DOCX, and image (OCR) document parsing.
 * Returns extracted text + metadata for each document.
 */
export class DocumentParser {
  /**
   * Parse a single document based on its file extension.
   * @param {string} filePath - Absolute path to the file
   * @param {string} originalName - Original filename (for type detection)
   * @returns {{ text: string, pages: number, method: string, ocrConfidence: number|null }}
   */
  static async parse(filePath, originalName = '') {
    const ext = path.extname(originalName || filePath).toLowerCase();

    switch (ext) {
      case '.pdf':
        return await this.parsePDF(filePath);
      case '.docx':
      case '.doc':
        return await this.parseDOCX(filePath);
      case '.jpg':
      case '.jpeg':
      case '.png':
      case '.bmp':
      case '.tiff':
      case '.tif':
      case '.webp':
        return await this.parseImage(filePath);
      case '.txt':
        return await this.parseTXT(filePath);
      default:
        return {
          text: `[Unsupported file format: ${ext}]`,
          pages: 0,
          method: 'unsupported',
          ocrConfidence: null
        };
    }
  }

  static async parsePDF(filePath) {
    try {
      const buffer = fs.readFileSync(filePath);
      const data = new Uint8Array(buffer);
      const doc = await pdfjs.getDocument({ data }).promise;
      const numPages = doc.numPages;

      // Extract text from all pages
      let allText = '';
      for (let i = 1; i <= numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map(item => item.str).join(' ');
        allText += pageText + '\n';
      }

      await doc.destroy();

      return {
        text: allText.trim() || '',
        pages: numPages,
        method: 'pdfjs-dist',
        ocrConfidence: null
      };
    } catch (err) {
      console.error('PDF parse error:', err.message);
      return {
        text: `[Error parsing PDF: ${err.message}]`,
        pages: 0,
        method: 'pdf-error',
        ocrConfidence: null
      };
    }
  }

  static async parseDOCX(filePath) {
    try {
      const buffer = fs.readFileSync(filePath);
      const result = await mammoth.extractRawText({ buffer });
      return {
        text: result.value || '',
        pages: Math.max(1, Math.ceil((result.value || '').length / 3000)),
        method: 'mammoth',
        ocrConfidence: null
      };
    } catch (err) {
      console.error('DOCX parse error:', err.message);
      return { text: `[Error reading DOCX: ${err.message}]`, pages: 0, method: 'error', ocrConfidence: null };
    }
  }

  static async parseImage(filePath) {
    try {
      const result = await Tesseract.recognize(filePath, 'eng', {
        logger: () => { } // suppress progress logs
      });
      return {
        text: result.data.text || '',
        pages: 1,
        method: 'tesseract-ocr',
        ocrConfidence: Math.round(result.data.confidence)
      };
    } catch (err) {
      console.error('OCR error:', err.message);
      return { text: `[OCR failed: ${err.message}]`, pages: 1, method: 'ocr-failed', ocrConfidence: 0 };
    }
  }

  static async parseTXT(filePath) {
    try {
      const text = fs.readFileSync(filePath, 'utf-8');
      return { text, pages: 1, method: 'text-read', ocrConfidence: null };
    } catch (err) {
      return { text: `[Error reading file: ${err.message}]`, pages: 0, method: 'error', ocrConfidence: null };
    }
  }

  /**
   * Parse multiple documents in a directory.
   * @param {Array<{path: string, originalname: string}>} files - Multer file objects
   * @returns {Array<{ filename, text, pages, method, ocrConfidence, size }>}
   */
  static async parseMultiple(files) {
    const results = [];
    for (const file of files) {
      const parsed = await this.parse(file.path, file.originalname);
      results.push({
        filename: file.originalname,
        size: file.size,
        ...parsed
      });
    }
    return results;
  }
}
