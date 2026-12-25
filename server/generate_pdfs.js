import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE = path.join(__dirname, 'data', 'sample_documents');
const PDF_OUT = path.join(BASE, 'pdf');

// ── Utility: wrap long lines to fit the page ──
function wrapLine(line, maxChars = 85) {
  if (line.length <= maxChars) return [line];
  const parts = [];
  let remaining = line;
  while (remaining.length > maxChars) {
    let breakAt = remaining.lastIndexOf(' ', maxChars);
    if (breakAt <= 0) breakAt = maxChars;
    parts.push(remaining.substring(0, breakAt));
    remaining = remaining.substring(breakAt).trimStart();
  }
  if (remaining) parts.push(remaining);
  return parts;
}

// ── Convert a .txt file → .pdf ──
function txtToPdf(inputPath, outputPath, title) {
  return new Promise((resolve, reject) => {
    const text = fs.readFileSync(inputPath, 'utf-8');
    const lines = text.split('\n');

    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 55, right: 55 },
      info: {
        Title: title,
        Author: 'Government of Karnataka / Bidder',
        Subject: 'Tender Document / Bid Submission',
        Keywords: 'tender, Karnataka, PWD, bid, eligibility',
      },
    });

    const stream = fs.createWriteStream(outputPath);
    doc.pipe(stream);

    // ── Header bar ──
    doc.rect(0, 0, doc.page.width, 35).fill('#1a237e');
    doc.fillColor('#ffffff').fontSize(9).font('Courier')
      .text(title, 55, 12, { width: doc.page.width - 110, align: 'center' });

    doc.fillColor('#000000');
    doc.moveDown(1.5);

    // ── Body ──
    const fontSize = 9;
    doc.font('Courier').fontSize(fontSize);
    const lineHeight = fontSize * 1.35;

    for (const rawLine of lines) {
      const wrapped = wrapLine(rawLine, 90);
      for (const wl of wrapped) {
        // Check if we need a new page
        if (doc.y + lineHeight > doc.page.height - 60) {
          doc.addPage();
          // Mini-header on continuation pages
          doc.rect(0, 0, doc.page.width, 25).fill('#283593');
          doc.fillColor('#ffffff').fontSize(7).font('Courier')
            .text(`${title} (continued)`, 55, 8, { width: doc.page.width - 110, align: 'center' });
          doc.fillColor('#000000').fontSize(fontSize).font('Courier');
          doc.y = 40;
        }

        // Style section separators (lines of === or ---)
        if (/^[=]{10,}$/.test(wl.trim())) {
          doc.fillColor('#1a237e').text(wl, { continued: false });
          doc.fillColor('#000000');
        } else if (/^[-─]{10,}$/.test(wl.trim())) {
          doc.fillColor('#37474f').text(wl, { continued: false });
          doc.fillColor('#000000');
        } else if (/^\[.*(?:MANDATORY|OPTIONAL).*\]/.test(wl.trim())) {
          // Highlight mandatory/optional tags
          doc.fillColor('#b71c1c').text(wl, { continued: false });
          doc.fillColor('#000000');
        } else if (/(?:PASSES|FAILS|REVIEW|NOTE|EXPECTED RESULT)/.test(wl)) {
          doc.fillColor('#4a148c').text(wl, { continued: false });
          doc.fillColor('#000000');
        } else {
          doc.text(wl, { continued: false });
        }
      }
    }

    // ── Footer on last page ──
    doc.moveDown(2);
    doc.rect(55, doc.y, doc.page.width - 110, 1).fill('#1a237e');

    doc.end();
    stream.on('finish', () => {
      console.log(`  ✅  ${path.basename(outputPath)}`);
      resolve();
    });
    stream.on('error', reject);
  });
}

// ── Merge multiple .txt files into a single PDF ──
function mergeTxtsToPdf(inputPaths, outputPath, title) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 55, right: 55 },
      info: {
        Title: title,
        Author: 'Bidder Submission',
        Subject: 'Bid Documents',
      },
    });

    const stream = fs.createWriteStream(outputPath);
    doc.pipe(stream);

    const fontSize = 9;
    const lineHeight = fontSize * 1.35;

    for (let fi = 0; fi < inputPaths.length; fi++) {
      if (fi > 0) doc.addPage();

      const filePath = inputPaths[fi];
      const docName = path.basename(filePath, '.txt').replace(/_/g, ' ');
      const text = fs.readFileSync(filePath, 'utf-8');
      const lines = text.split('\n');

      // Header for each document section
      doc.rect(0, 0, doc.page.width, 35).fill('#1a237e');
      doc.fillColor('#ffffff').fontSize(9).font('Courier')
        .text(`${title} — ${docName}`, 55, 12, { width: doc.page.width - 110, align: 'center' });

      doc.fillColor('#000000').fontSize(fontSize).font('Courier');
      doc.y = 55;

      for (const rawLine of lines) {
        const wrapped = wrapLine(rawLine, 90);
        for (const wl of wrapped) {
          if (doc.y + lineHeight > doc.page.height - 60) {
            doc.addPage();
            doc.rect(0, 0, doc.page.width, 25).fill('#283593');
            doc.fillColor('#ffffff').fontSize(7).font('Courier')
              .text(`${title} — ${docName} (continued)`, 55, 8, { width: doc.page.width - 110, align: 'center' });
            doc.fillColor('#000000').fontSize(fontSize).font('Courier');
            doc.y = 40;
          }

          if (/^[=]{10,}$/.test(wl.trim())) {
            doc.fillColor('#1a237e').text(wl, { continued: false });
            doc.fillColor('#000000');
          } else if (/^[-─]{10,}$/.test(wl.trim())) {
            doc.fillColor('#37474f').text(wl, { continued: false });
            doc.fillColor('#000000');
          } else {
            doc.text(wl, { continued: false });
          }
        }
      }
    }

    doc.end();
    stream.on('finish', () => {
      console.log(`  ✅  ${path.basename(outputPath)}`);
      resolve();
    });
    stream.on('error', reject);
  });
}

// ──────────────────────────────────────────────────
//  MAIN
// ──────────────────────────────────────────────────
async function main() {
  // Create output directories
  const tenderOut = path.join(PDF_OUT, 'tender');
  const biddersOut = path.join(PDF_OUT, 'bidders');
  fs.mkdirSync(tenderOut, { recursive: true });
  fs.mkdirSync(biddersOut, { recursive: true });

  console.log('\n📄 Generating PDFs...\n');

  // ── 1. Tender Document ──
  console.log('📋 Tender Document:');
  await txtToPdf(
    path.join(BASE, 'tender', 'GOK_PWD_TENDER_2026_0187.txt'),
    path.join(tenderOut, 'GOK_PWD_TENDER_2026_0187.pdf'),
    'GOK/PWD/KSHIP/2026/0187 — Karnataka PWD Tender'
  );

  // ── 2. Bidder 1 — Multiple files merged into one PDF ──
  console.log('\n👤 Bidder 1 (Karnataka Roads & Infrastructure — ELIGIBLE):');
  const bidder1Dir = path.join(BASE, 'bidders', 'bidder_1_karnataka_roads_infra');
  const bidder1Files = [
    'Company_Profile.txt',
    'Financial_Statements.txt',
    'Project_Experience.txt',
    'GST_Certificate.txt',
    'PAN_Card.txt',
    'EMD_Bank_Guarantee.txt',
    'PWD_Registration.txt',
    'Equipment_List.txt',
    'Key_Personnel.txt',
    'ISO_Certificates.txt',
  ].map(f => path.join(bidder1Dir, f));

  await mergeTxtsToPdf(
    bidder1Files,
    path.join(biddersOut, 'Bidder_1_Karnataka_Roads_Infrastructure.pdf'),
    'Bidder 1 — Karnataka Roads & Infrastructure Pvt. Ltd.'
  );

  // ── 3. Bidder 2 ──
  console.log('\n👤 Bidder 2 (Deccan Highway Builders — ELIGIBLE):');
  await txtToPdf(
    path.join(BASE, 'bidders', 'bidder_2_deccan_highway', 'Bid_Submission_Complete.txt'),
    path.join(biddersOut, 'Bidder_2_Deccan_Highway_Builders.pdf'),
    'Bidder 2 — Deccan Highway Builders Ltd.'
  );

  // ── 4. Bidder 3 ──
  console.log('\n👤 Bidder 3 (Prashant Constructions — INELIGIBLE):');
  await txtToPdf(
    path.join(BASE, 'bidders', 'bidder_3_prashant_constructions', 'Bid_Submission_Complete.txt'),
    path.join(biddersOut, 'Bidder_3_Prashant_Constructions.pdf'),
    'Bidder 3 — Prashant Constructions'
  );

  // ── 5. Bidder 4 ──
  console.log('\n👤 Bidder 4 (Southern Infra — INELIGIBLE):');
  await txtToPdf(
    path.join(BASE, 'bidders', 'bidder_4_southern_infra', 'Bid_Submission_Complete.txt'),
    path.join(biddersOut, 'Bidder_4_Southern_Infra_Projects.pdf'),
    'Bidder 4 — Southern Infra Projects Pvt. Ltd.'
  );

  // ── 6. Bidder 5 ──
  console.log('\n👤 Bidder 5 (Mahalakshmi Infra — NEEDS REVIEW):');
  await txtToPdf(
    path.join(BASE, 'bidders', 'bidder_5_mahalakshmi_infra', 'Bid_Submission_Complete.txt'),
    path.join(biddersOut, 'Bidder_5_Mahalakshmi_Infrastructure.pdf'),
    'Bidder 5 — Mahalakshmi Infrastructure & Engineering Ltd.'
  );

  console.log('\n✅ All PDFs generated successfully!');
  console.log(`📂 Output directory: ${PDF_OUT}\n`);
}

main().catch(err => {
  console.error('❌ Error generating PDFs:', err);
  process.exit(1);
});
