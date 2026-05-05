// ===== Mock Tender Data =====
export const sampleTender = {
  id: 'CRPF/TENDER/2026/0042',
  title: 'Supply and Installation of Surveillance Equipment for CRPF Establishments',
  department: 'Central Reserve Police Force (CRPF)',
  publishDate: '2026-03-15',
  deadline: '2026-05-30',
  estimatedValue: '₹12.5 Crore',
  category: 'Security & Surveillance Equipment',
  criteria: [
    {
      id: 'C1', name: 'Minimum Annual Turnover',
      description: 'The bidder must have a minimum average annual turnover of ₹5 Crore from similar supply contracts over the last 3 financial years (FY 2023-24, 2024-25, 2025-26).',
      type: 'financial', mandatory: true,
      threshold: '₹5 Crore', metric: 'INR', comparisonType: 'gte'
    },
    {
      id: 'C2', name: 'Past Experience — Similar Projects',
      description: 'The bidder must have successfully completed at least 3 similar projects (supply of surveillance/security equipment to government or PSU organisations) in the last 5 years.',
      type: 'technical', mandatory: true,
      threshold: '3 projects', metric: 'count', comparisonType: 'gte'
    },
    {
      id: 'C3', name: 'Valid GST Registration',
      description: 'The bidder must hold a valid Goods and Services Tax (GST) registration certificate.',
      type: 'compliance', mandatory: true,
      threshold: 'Valid', metric: 'boolean', comparisonType: 'eq'
    },
    {
      id: 'C4', name: 'ISO 9001:2015 Certification',
      description: 'The bidder must possess a valid ISO 9001:2015 Quality Management System certification from an accredited body.',
      type: 'compliance', mandatory: true,
      threshold: 'Valid', metric: 'boolean', comparisonType: 'eq'
    },
    {
      id: 'C5', name: 'EMD / Bid Security',
      description: 'The bidder must submit Earnest Money Deposit (EMD) of ₹25 Lakh in the form of a Bank Guarantee or Demand Draft from a scheduled bank.',
      type: 'financial', mandatory: true,
      threshold: '₹25 Lakh', metric: 'INR', comparisonType: 'gte'
    },
    {
      id: 'C6', name: 'PAN Card',
      description: 'The bidder must provide a copy of valid Permanent Account Number (PAN) card issued by the Income Tax Department.',
      type: 'compliance', mandatory: true,
      threshold: 'Valid', metric: 'boolean', comparisonType: 'eq'
    },
    {
      id: 'C7', name: 'OEM Authorization',
      description: 'If the bidder is not the Original Equipment Manufacturer (OEM), a valid authorization letter from the OEM must be submitted.',
      type: 'technical', mandatory: true,
      threshold: 'Valid', metric: 'boolean', comparisonType: 'eq'
    },
    {
      id: 'C8', name: 'ISO 14001 Environmental Certification',
      description: 'The bidder should preferably hold ISO 14001 Environmental Management System certification. This will carry additional evaluation weightage.',
      type: 'compliance', mandatory: false,
      threshold: 'Preferred', metric: 'boolean', comparisonType: 'eq'
    }
  ]
};

// ===== Mock Bidder Data =====
export const sampleBidders = [
  {
    id: 'B1', name: 'SecureVision Technologies Pvt. Ltd.', shortName: 'SV',
    documents: [
      { name: 'Company_Profile.pdf', type: 'PDF', size: '2.4 MB', ocrNeeded: false },
      { name: 'Financial_Statements_3Y.pdf', type: 'PDF', size: '5.1 MB', ocrNeeded: false },
      { name: 'GST_Certificate.jpg', type: 'Image', size: '1.2 MB', ocrNeeded: true },
      { name: 'ISO_9001_Certificate.pdf', type: 'PDF', size: '0.8 MB', ocrNeeded: false },
      { name: 'Project_Completion_Certificates.pdf', type: 'PDF', size: '3.6 MB', ocrNeeded: false },
      { name: 'PAN_Card.jpg', type: 'Image', size: '0.5 MB', ocrNeeded: true },
      { name: 'EMD_BankGuarantee.pdf', type: 'PDF', size: '1.1 MB', ocrNeeded: false },
      { name: 'OEM_Authorization.pdf', type: 'PDF', size: '0.6 MB', ocrNeeded: false },
      { name: 'ISO_14001_Certificate.pdf', type: 'PDF', size: '0.7 MB', ocrNeeded: false }
    ],
    evaluations: {
      C1: { status: 'eligible', value: '₹8.2 Crore (avg.)', confidence: 95, source: 'Financial_Statements_3Y.pdf, Page 12', reason: 'Average annual turnover of ₹8.2 Crore exceeds the minimum requirement of ₹5 Crore.' },
      C2: { status: 'eligible', value: '5 projects', confidence: 92, source: 'Project_Completion_Certificates.pdf, Pages 1-15', reason: '5 similar surveillance equipment supply projects to government entities identified and verified.' },
      C3: { status: 'eligible', value: 'GSTIN: 07AABCS1234F1ZP', confidence: 88, source: 'GST_Certificate.jpg (OCR)', reason: 'Valid GST registration extracted via OCR. GSTIN format verified.' },
      C4: { status: 'eligible', value: 'ISO 9001:2015 — Valid till Dec 2027', confidence: 96, source: 'ISO_9001_Certificate.pdf', reason: 'ISO 9001:2015 certificate from Bureau Veritas, valid until December 2027.' },
      C5: { status: 'eligible', value: '₹25 Lakh — BG from SBI', confidence: 97, source: 'EMD_BankGuarantee.pdf', reason: 'Bank Guarantee of ₹25 Lakh from State Bank of India, valid for 6 months.' },
      C6: { status: 'eligible', value: 'PAN: AABCS1234F', confidence: 85, source: 'PAN_Card.jpg (OCR)', reason: 'PAN card extracted via OCR. Number format validated against standard pattern.' },
      C7: { status: 'eligible', value: 'Authorization from Hikvision', confidence: 94, source: 'OEM_Authorization.pdf', reason: 'Valid OEM authorization letter from Hikvision dated March 2026.' },
      C8: { status: 'eligible', value: 'ISO 14001:2015 — Valid till Nov 2027', confidence: 93, source: 'ISO_14001_Certificate.pdf', reason: 'ISO 14001:2015 certificate provided. This is an optional criterion and adds evaluation weightage.' }
    },
    overallStatus: 'eligible'
  },
  {
    id: 'B2', name: 'Bharat Defence Solutions Ltd.', shortName: 'BD',
    documents: [
      { name: 'CompanyProfile_BDS.docx', type: 'Word', size: '1.8 MB', ocrNeeded: false },
      { name: 'AuditedAccounts_2023-26.pdf', type: 'PDF', size: '4.7 MB', ocrNeeded: false },
      { name: 'GST_Reg.pdf', type: 'PDF', size: '0.9 MB', ocrNeeded: false },
      { name: 'ISO9001_Cert_Scan.jpg', type: 'Image', size: '2.1 MB', ocrNeeded: true },
      { name: 'WorkOrders_Compilation.pdf', type: 'PDF', size: '6.2 MB', ocrNeeded: false },
      { name: 'PAN_Copy.pdf', type: 'PDF', size: '0.3 MB', ocrNeeded: false },
      { name: 'DD_EMD_25L.pdf', type: 'PDF', size: '0.5 MB', ocrNeeded: false },
      { name: 'OEM_Letter_Dahua.pdf', type: 'PDF', size: '0.8 MB', ocrNeeded: false }
    ],
    evaluations: {
      C1: { status: 'eligible', value: '₹6.8 Crore (avg.)', confidence: 93, source: 'AuditedAccounts_2023-26.pdf, Page 8', reason: 'Average annual turnover of ₹6.8 Crore exceeds ₹5 Crore threshold.' },
      C2: { status: 'eligible', value: '4 projects', confidence: 89, source: 'WorkOrders_Compilation.pdf, Pages 3-22', reason: '4 completed projects for MoD, BSF, and CISF involving surveillance equipment.' },
      C3: { status: 'eligible', value: 'GSTIN: 09AABCB5678D1Z5', confidence: 97, source: 'GST_Reg.pdf', reason: 'Digital GST certificate provided. Registration active and valid.' },
      C4: { status: 'review', value: 'ISO 9001:2015 — Partially legible', confidence: 52, source: 'ISO9001_Cert_Scan.jpg (OCR)', reason: 'Scanned certificate is partially legible. Expiry date could not be read with confidence. OCR confidence is below threshold. Manual review required to verify validity period.' },
      C5: { status: 'eligible', value: '₹25 Lakh — DD from PNB', confidence: 96, source: 'DD_EMD_25L.pdf', reason: 'Demand Draft of ₹25 Lakh from Punjab National Bank.' },
      C6: { status: 'eligible', value: 'PAN: AABCB5678D', confidence: 98, source: 'PAN_Copy.pdf', reason: 'Clear digital PAN copy provided. Number validated.' },
      C7: { status: 'eligible', value: 'Authorization from Dahua', confidence: 91, source: 'OEM_Letter_Dahua.pdf', reason: 'Valid OEM authorization from Dahua Technology, dated Feb 2026.' },
      C8: { status: 'ineligible', value: 'Not submitted', confidence: 100, source: 'N/A', reason: 'ISO 14001 certificate not included in submission. Optional criterion — does not affect eligibility but reduces evaluation score.' }
    },
    overallStatus: 'review'
  },
  {
    id: 'B3', name: 'Eagle Eye Security Systems', shortName: 'EE',
    documents: [
      { name: 'EagleEye_Profile.pdf', type: 'PDF', size: '1.5 MB', ocrNeeded: false },
      { name: 'Financial_Report_Scan.jpg', type: 'Image', size: '3.8 MB', ocrNeeded: true },
      { name: 'GST_Certificate.pdf', type: 'PDF', size: '0.7 MB', ocrNeeded: false },
      { name: 'ISO_Certificate.pdf', type: 'PDF', size: '0.9 MB', ocrNeeded: false },
      { name: 'Experience_Letters.pdf', type: 'PDF', size: '2.3 MB', ocrNeeded: false },
      { name: 'PAN.pdf', type: 'PDF', size: '0.2 MB', ocrNeeded: false },
      { name: 'EMD_Receipt.pdf', type: 'PDF', size: '0.4 MB', ocrNeeded: false }
    ],
    evaluations: {
      C1: { status: 'review', value: '₹4.8 Crore (estimated)', confidence: 45, source: 'Financial_Report_Scan.jpg (OCR)', reason: 'Financial statement is a scanned photograph. OCR extracted an estimated value of ₹4.8 Crore but confidence is low due to poor image quality. The value is close to the ₹5 Crore threshold. Manual verification of the original financial document is strongly recommended.' },
      C2: { status: 'eligible', value: '3 projects', confidence: 87, source: 'Experience_Letters.pdf, Pages 1-9', reason: '3 experience letters from government clients for CCTV/surveillance supply projects.' },
      C3: { status: 'eligible', value: 'GSTIN: 27AAACE3456G1ZQ', confidence: 96, source: 'GST_Certificate.pdf', reason: 'Valid GST certificate in digital format. Active registration confirmed.' },
      C4: { status: 'eligible', value: 'ISO 9001:2015 — Valid till Aug 2027', confidence: 94, source: 'ISO_Certificate.pdf', reason: 'Valid ISO 9001:2015 certificate from TÜV SÜD.' },
      C5: { status: 'eligible', value: '₹25 Lakh', confidence: 93, source: 'EMD_Receipt.pdf', reason: 'EMD payment receipt of ₹25 Lakh via RTGS verified.' },
      C6: { status: 'eligible', value: 'PAN: AAACE3456G', confidence: 99, source: 'PAN.pdf', reason: 'Digital PAN card copy. Clearly legible.' },
      C7: { status: 'review', value: 'OEM letter not found', confidence: 30, source: 'All documents reviewed', reason: 'No OEM authorization letter found in the submission. The bidder\'s profile indicates they may be an OEM themselves for some products, but this could not be conclusively determined. Manual clarification required.' },
      C8: { status: 'ineligible', value: 'Not submitted', confidence: 100, source: 'N/A', reason: 'Not provided. Optional criterion.' }
    },
    overallStatus: 'review'
  },
  {
    id: 'B4', name: 'Pinnacle Infra & Tech Pvt. Ltd.', shortName: 'PI',
    documents: [
      { name: 'Pinnacle_CompanyBrochure.pdf', type: 'PDF', size: '3.2 MB', ocrNeeded: false },
      { name: 'BalanceSheet_FY24-26.pdf', type: 'PDF', size: '4.5 MB', ocrNeeded: false },
      { name: 'GST_Reg_Certificate.pdf', type: 'PDF', size: '0.6 MB', ocrNeeded: false },
      { name: 'PAN_Card_Scan.jpg', type: 'Image', size: '0.8 MB', ocrNeeded: true },
      { name: 'EMD_BG_HDFC.pdf', type: 'PDF', size: '1.0 MB', ocrNeeded: false }
    ],
    evaluations: {
      C1: { status: 'eligible', value: '₹9.1 Crore (avg.)', confidence: 96, source: 'BalanceSheet_FY24-26.pdf, Page 5', reason: 'Average annual turnover is ₹9.1 Crore, well above the ₹5 Crore threshold.' },
      C2: { status: 'ineligible', value: '1 project', confidence: 88, source: 'Pinnacle_CompanyBrochure.pdf, Pages 8-10', reason: 'Only 1 similar project identified (CCTV installation for a municipal corporation). The minimum requirement is 3 similar projects. Bidder does not meet this criterion.' },
      C3: { status: 'eligible', value: 'GSTIN: 06AABCP7890H1Z3', confidence: 97, source: 'GST_Reg_Certificate.pdf', reason: 'Valid GST registration. Active status confirmed.' },
      C4: { status: 'ineligible', value: 'Not submitted', confidence: 100, source: 'All documents reviewed', reason: 'ISO 9001:2015 certificate was not found in the submission. This is a mandatory criterion. Bidder is ineligible.' },
      C5: { status: 'eligible', value: '₹25 Lakh — BG from HDFC', confidence: 95, source: 'EMD_BG_HDFC.pdf', reason: 'Bank Guarantee of ₹25 Lakh from HDFC Bank.' },
      C6: { status: 'eligible', value: 'PAN: AABCP7890H', confidence: 82, source: 'PAN_Card_Scan.jpg (OCR)', reason: 'PAN extracted from scanned image. Number format validated.' },
      C7: { status: 'ineligible', value: 'Not submitted', confidence: 100, source: 'All documents reviewed', reason: 'No OEM authorization letter submitted. Company brochure does not indicate OEM status. Mandatory criterion not met.' },
      C8: { status: 'ineligible', value: 'Not submitted', confidence: 100, source: 'N/A', reason: 'Not provided. Optional criterion.' }
    },
    overallStatus: 'ineligible'
  },
  {
    id: 'B5', name: 'Quantum Surveillance India Ltd.', shortName: 'QS',
    documents: [
      { name: 'QSI_Profile_2026.pdf', type: 'PDF', size: '2.8 MB', ocrNeeded: false },
      { name: 'CA_Certified_Financials.pdf', type: 'PDF', size: '6.1 MB', ocrNeeded: false },
      { name: 'GSTIN_Certificate.pdf', type: 'PDF', size: '0.5 MB', ocrNeeded: false },
      { name: 'ISO9001_2015.pdf', type: 'PDF', size: '0.9 MB', ocrNeeded: false },
      { name: 'ProjectCompletionCerts.pdf', type: 'PDF', size: '4.8 MB', ocrNeeded: false },
      { name: 'PAN_Card.pdf', type: 'PDF', size: '0.3 MB', ocrNeeded: false },
      { name: 'BG_EMD_SBI.pdf', type: 'PDF', size: '1.2 MB', ocrNeeded: false },
      { name: 'OEM_Auth_Bosch.pdf', type: 'PDF', size: '0.7 MB', ocrNeeded: false },
      { name: 'ISO14001_Cert.pdf', type: 'PDF', size: '0.8 MB', ocrNeeded: false }
    ],
    evaluations: {
      C1: { status: 'eligible', value: '₹14.3 Crore (avg.)', confidence: 98, source: 'CA_Certified_Financials.pdf, Page 3', reason: 'CA-certified financials show average annual turnover of ₹14.3 Crore. Significantly exceeds ₹5 Crore.' },
      C2: { status: 'eligible', value: '7 projects', confidence: 95, source: 'ProjectCompletionCerts.pdf, Pages 1-28', reason: '7 similar projects completed for CRPF, BSF, Indian Army, and state police forces.' },
      C3: { status: 'eligible', value: 'GSTIN: 33AABCQ2345J1Z8', confidence: 99, source: 'GSTIN_Certificate.pdf', reason: 'Clear digital GST certificate. Active registration.' },
      C4: { status: 'eligible', value: 'ISO 9001:2015 — Valid till Mar 2028', confidence: 97, source: 'ISO9001_2015.pdf', reason: 'ISO 9001:2015 from BSI Group. Valid until March 2028.' },
      C5: { status: 'eligible', value: '₹25 Lakh — BG from SBI', confidence: 98, source: 'BG_EMD_SBI.pdf', reason: 'Bank Guarantee of ₹25 Lakh from SBI. Validity covers tender period.' },
      C6: { status: 'eligible', value: 'PAN: AABCQ2345J', confidence: 99, source: 'PAN_Card.pdf', reason: 'Clear digital PAN copy provided.' },
      C7: { status: 'eligible', value: 'Authorization from Bosch Security', confidence: 96, source: 'OEM_Auth_Bosch.pdf', reason: 'Valid OEM authorization from Bosch Security Systems, March 2026.' },
      C8: { status: 'eligible', value: 'ISO 14001:2015 — Valid till Jan 2028', confidence: 95, source: 'ISO14001_Cert.pdf', reason: 'Optional criterion met. ISO 14001:2015 certificate from BSI Group.' }
    },
    overallStatus: 'eligible'
  },
  {
    id: 'B6', name: 'Apex Safety & Communications', shortName: 'AS',
    documents: [
      { name: 'Apex_Profile.pdf', type: 'PDF', size: '1.9 MB', ocrNeeded: false },
      { name: 'TurnoverCertificate_CA.pdf', type: 'PDF', size: '1.4 MB', ocrNeeded: false },
      { name: 'GST_Scan.jpg', type: 'Image', size: '1.8 MB', ocrNeeded: true },
      { name: 'ISO_Cert_Photo.jpg', type: 'Image', size: '2.5 MB', ocrNeeded: true },
      { name: 'WorkOrders.pdf', type: 'PDF', size: '3.1 MB', ocrNeeded: false },
      { name: 'PAN.pdf', type: 'PDF', size: '0.3 MB', ocrNeeded: false },
      { name: 'EMD_DD.pdf', type: 'PDF', size: '0.4 MB', ocrNeeded: false },
      { name: 'OEM_CP_Plus.pdf', type: 'PDF', size: '0.6 MB', ocrNeeded: false }
    ],
    evaluations: {
      C1: { status: 'ineligible', value: '₹3.2 Crore (avg.)', confidence: 91, source: 'TurnoverCertificate_CA.pdf', reason: 'CA-certified turnover certificate shows average annual turnover of ₹3.2 Crore. This is below the minimum requirement of ₹5 Crore. Bidder does not meet this criterion.' },
      C2: { status: 'eligible', value: '4 projects', confidence: 86, source: 'WorkOrders.pdf, Pages 2-14', reason: '4 work orders for CCTV and surveillance systems for government buildings.' },
      C3: { status: 'eligible', value: 'GSTIN: 29AAACA4567K1Z2', confidence: 78, source: 'GST_Scan.jpg (OCR)', reason: 'GST certificate extracted via OCR from photograph. Registration appears valid.' },
      C4: { status: 'review', value: 'ISO 9001 — Date unclear', confidence: 48, source: 'ISO_Cert_Photo.jpg (OCR)', reason: 'ISO certificate submitted as a photograph. The certification body and standard (ISO 9001) are identifiable, but the validity dates are blurred and unreadable. Cannot confirm if the certificate is currently valid. Manual review of original certificate required.' },
      C5: { status: 'eligible', value: '₹25 Lakh — DD from Canara Bank', confidence: 94, source: 'EMD_DD.pdf', reason: 'Demand Draft of ₹25 Lakh from Canara Bank.' },
      C6: { status: 'eligible', value: 'PAN: AAACA4567K', confidence: 99, source: 'PAN.pdf', reason: 'Digital PAN provided. Valid format.' },
      C7: { status: 'eligible', value: 'Authorization from CP Plus', confidence: 90, source: 'OEM_CP_Plus.pdf', reason: 'OEM authorization from CP Plus (Aditya Infotech Ltd.).' },
      C8: { status: 'ineligible', value: 'Not submitted', confidence: 100, source: 'N/A', reason: 'Not provided. Optional criterion.' }
    },
    overallStatus: 'ineligible'
  }
];

// ===== Audit Log =====
export const auditLog = [
  { time: '2026-05-02 10:00:12', action: 'Tender document <strong>CRPF/TENDER/2026/0042</strong> uploaded by Officer ID: CRPF-PO-1042' },
  { time: '2026-05-02 10:00:15', action: 'AI extraction initiated — parsing tender document for eligibility criteria' },
  { time: '2026-05-02 10:00:38', action: '<strong>8 eligibility criteria</strong> extracted (7 mandatory, 1 optional). Awaiting officer review.' },
  { time: '2026-05-02 10:01:02', action: 'Officer confirmed extracted criteria. Proceeding to bidder evaluation.' },
  { time: '2026-05-02 10:01:10', action: 'Bidder submissions uploaded: <strong>6 bidders</strong>, 51 documents total' },
  { time: '2026-05-02 10:01:15', action: 'Document processing initiated — OCR pipeline activated for 7 scanned/image documents' },
  { time: '2026-05-02 10:02:45', action: 'OCR completed. 5 documents processed with high confidence (>85%). 2 documents flagged with low confidence.' },
  { time: '2026-05-02 10:03:00', action: 'AI evaluation initiated for all 6 bidders against 8 criteria (48 evaluations)' },
  { time: '2026-05-02 10:04:30', action: 'Evaluation complete. Results: <strong>2 Eligible</strong>, <strong>2 Ineligible</strong>, <strong>2 Need Review</strong>' },
  { time: '2026-05-02 10:04:32', action: 'Consolidated evaluation report generated. Awaiting officer sign-off.' },
  { time: '2026-05-02 10:04:33', action: '3 ambiguous cases flagged for manual review with detailed explanations.' }
];
