import Papa from 'papaparse';
import type {
  AcademicYear,
  CsvDryRunRow,
  Division,
  ImportErrorDetail,
  PracticalBatch,
  Programme,
  Semester,
  StudentRecord,
  StudentStatus,
} from '@/types/erp';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/;
const PRN_RE = /^[A-Z0-9-]{6,24}$/i;

const VALID_PROGRAMMES: Programme[] = ['BCA', 'BCS'];
const VALID_YEARS: AcademicYear[] = ['FY', 'SY', 'TY'];
const VALID_DIVS: Division[] = ['A', 'B'];
const VALID_BATCHES: PracticalBatch[] = ['P1', 'P2', 'P3'];
const VALID_STATUS: StudentStatus[] = ['Active', 'Probation', 'Detained', 'Alumni'];

export const STUDENT_CSV_TEMPLATE = `prn,rollNo,name,email,phone,programme,year,semester,division,batch,admissionYear,status
MACA26BCA091,391,Zoya Shaikh,zoya.shaikh@student.maca.erp,9823012345,BCA,TY,5,A,P1,2024,Active
MACA26BCS092,492,Ayaan Deshmukh,ayaan.d@student.maca.erp,9823098765,BCS,SY,3,B,P2,2025,Active
BADPRN,99,Invalid Sample,bad-email,12345,BBA,XY,9,C,P9,2024,Active`;

export function parseAndValidateStudentCsv(
  csvText: string,
  existingStudents: StudentRecord[],
): Promise<CsvDryRunRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(csvText.trim(), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        const existingPrns = new Set(existingStudents.map((s) => s.prn.toUpperCase()));
        const existingEmails = new Set(existingStudents.map((s) => s.email.toLowerCase()));
        const seenPrns = new Set<string>();
        const seenEmails = new Set<string>();

        const rows: CsvDryRunRow[] = results.data.map((raw, idx) => {
          const rowNumber = idx + 2; // +1 header, +1 1-indexed
          const errors: ImportErrorDetail[] = [];

          const prn = (raw.prn || '').trim().toUpperCase();
          const rollNo = (raw.rollNo || '').trim();
          const name = (raw.name || '').trim();
          const email = (raw.email || '').trim().toLowerCase();
          const phone = (raw.phone || '').trim().replace(/\D/g, '');
          const programme = (raw.programme || '').trim().toUpperCase() as Programme;
          const year = (raw.year || '').trim().toUpperCase() as AcademicYear;
          const semNum = Number((raw.semester || '').trim());
          const division = (raw.division || '').trim().toUpperCase() as Division;
          const batch = (raw.batch || '').trim().toUpperCase() as PracticalBatch;
          const admissionYear = (raw.admissionYear || '').trim();
          const status = ((raw.status || 'Active').trim() || 'Active') as StudentStatus;

          if (!PRN_RE.test(prn)) errors.push({ field: 'prn', message: 'PRN must be 6–24 alphanumeric chars' });
          else if (existingPrns.has(prn)) errors.push({ field: 'prn', message: 'PRN already exists in DB' });
          else if (seenPrns.has(prn)) errors.push({ field: 'prn', message: 'Duplicate PRN inside CSV' });

          if (!rollNo) errors.push({ field: 'rollNo', message: 'Roll number is required' });
          if (name.length < 3) errors.push({ field: 'name', message: 'Full name min 3 chars' });

          if (!EMAIL_RE.test(email)) errors.push({ field: 'email', message: 'Invalid email format' });
          else if (existingEmails.has(email)) errors.push({ field: 'email', message: 'Email already registered' });
          else if (seenEmails.has(email)) errors.push({ field: 'email', message: 'Duplicate email inside CSV' });

          if (!PHONE_RE.test(phone)) errors.push({ field: 'phone', message: '10-digit Indian mobile required' });
          if (!VALID_PROGRAMMES.includes(programme)) errors.push({ field: 'programme', message: 'Must be BCA or BCS' });
          if (!VALID_YEARS.includes(year)) errors.push({ field: 'year', message: 'Must be FY, SY, or TY' });
          if (!Number.isInteger(semNum) || semNum < 1 || semNum > 6) {
            errors.push({ field: 'semester', message: 'Semester must be 1–6' });
          } else {
            const expectedSem =
              year === 'FY' ? [1, 2] : year === 'SY' ? [3, 4] : year === 'TY' ? [5, 6] : [];
            if (expectedSem.length && !expectedSem.includes(semNum)) {
              errors.push({ field: 'semester', message: `${year} allows Sem ${expectedSem.join(' or ')}` });
            }
          }
          if (!VALID_DIVS.includes(division)) errors.push({ field: 'division', message: 'Division must be A or B' });
          if (!VALID_BATCHES.includes(batch)) errors.push({ field: 'batch', message: 'Batch must be P1, P2, or P3' });
          if (!/^\d{4}$/.test(admissionYear)) errors.push({ field: 'admissionYear', message: '4-digit year required' });
          if (!VALID_STATUS.includes(status)) errors.push({ field: 'status', message: 'Invalid status' });

          if (prn) seenPrns.add(prn);
          if (email) seenEmails.add(email);

          const isValid = errors.length === 0;
          return {
            rowNumber,
            raw,
            errors,
            isValid,
            normalized: isValid
              ? {
                  prn,
                  rollNo,
                  name,
                  email,
                  phone,
                  programme,
                  year,
                  semester: semNum as Semester,
                  division,
                  batch,
                  admissionYear,
                  status,
                }
              : undefined,
          };
        });

        resolve(rows);
      },
      error: (err: Error) => reject(err),
    });
  });
}

export function downloadCsvFile(filename: string, headers: string[], rows: (string | number)[][]): void {
  const csv = Papa.unparse({ fields: headers, data: rows });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadErrorCsv(rows: CsvDryRunRow[]): void {
  const invalid = rows.filter((r) => !r.isValid);
  const headers = ['rowNumber', 'prn', 'rollNo', 'name', 'email', 'phone', 'programme', 'year', 'semester', 'division', 'batch', 'errors'];
  const data = invalid.map((r) => [
    r.rowNumber,
    r.raw.prn || '',
    r.raw.rollNo || '',
    r.raw.name || '',
    r.raw.email || '',
    r.raw.phone || '',
    r.raw.programme || '',
    r.raw.year || '',
    r.raw.semester || '',
    r.raw.division || '',
    r.raw.batch || '',
    r.errors.map((e) => `${e.field}: ${e.message}`).join(' | '),
  ]);
  downloadCsvFile('maca_import_errors.csv', headers, data);
}
