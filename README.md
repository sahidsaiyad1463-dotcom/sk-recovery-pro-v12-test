# SK Recovery Pro v1.2
Mobile-first recovery workflow prototype extended from v1.1.

## v1.2 additions
- Import PDF, JPG, JPEG, PNG and CSV.
- Browser-side PDF text extraction with PDF.js; image and scanned-PDF OCR with Tesseract.js (English language data).
- Editable import preview, duplicate-account skipping, import progress.
- Delete test data, delete last imported batch, and delete all local records with confirmation.
- Existing v1.1 dashboard based on the actual `overdueCount` field, customer details, call, follow-ups, home visits, payment updates and reports retained.

## OCR and internet
PDF.js and Tesseract.js are loaded from public CDNs. First-time OCR requires internet access; OCR is not guaranteed for blurred, rotated, handwritten or poorly scanned reports. Verify every field in Preview. No data is saved until the user presses Import valid rows.

## Safety
This remains a demonstration prototype. Browser localStorage is not encrypted or bank-grade secure. Do not enter real customer or confidential bank data. Before any real use, obtain written Bank IT/Security approval and a professional security review. This build does not provide authentication, server-side access control, audit-grade tamper resistance or encryption at rest.
