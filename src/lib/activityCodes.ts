// Activiteiten zoals aangeleverd door de klant (Syntess urensoorten). Urensoort 1 = projecturen, 10 = indirecte uren.
export interface ActivityCode {
  code: string;
  description: string;
  urensoort: 1 | 10;
  tarief: string;
  tariefsoort: '' | 'STD' | 'NUL';
  type: 'Werk' | 'Verlof';
}

export const ACTIVITY_CODES: ActivityCode[] = [
  { code: '01', description: 'Arbeid Intern < 630A (bouwtijd)', urensoort: 1, tarief: 'F001', tariefsoort: '', type: 'Werk' },
  { code: '01E', description: 'Arbeid Intern < 630A (Extra)', urensoort: 1, tarief: 'F001', tariefsoort: '', type: 'Werk' },
  { code: '02', description: 'Arbeid int. > 630A < 1000A', urensoort: 1, tarief: 'F002', tariefsoort: '', type: 'Werk' },
  { code: '04', description: 'Arbeid int. > 1000A', urensoort: 1, tarief: 'F002', tariefsoort: '', type: 'Werk' },
  { code: '05', description: 'Leerling Stagiair', urensoort: 1, tarief: 'F004', tariefsoort: '', type: 'Werk' },
  { code: '06', description: 'Arbeid ZZP / inleners', urensoort: 1, tarief: 'F003', tariefsoort: 'NUL', type: 'Werk' },
  { code: '07', description: 'Arbeid Extern laag', urensoort: 1, tarief: 'F008', tariefsoort: '', type: 'Werk' },
  { code: '08', description: 'Arbeid Extern Hoog', urensoort: 1, tarief: 'F006', tariefsoort: '', type: 'Werk' },
  { code: '09', description: 'Intern Transport', urensoort: 10, tarief: 'F005', tariefsoort: 'STD', type: 'Werk' },
  { code: '10', description: 'Uurtarief intercompany', urensoort: 1, tarief: 'F009', tariefsoort: '', type: 'Werk' },
  { code: '11', description: 'Algemene werkzaamheden', urensoort: 10, tarief: 'F003', tariefsoort: 'STD', type: 'Werk' },
  { code: '12', description: 'Opruim werkzaamheden', urensoort: 10, tarief: 'F003', tariefsoort: 'STD', type: 'Werk' },
  { code: '13', description: 'Kantoor', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '14', description: 'Intern transport Projecten', urensoort: 1, tarief: 'F005', tariefsoort: 'STD', type: 'Werk' },
  { code: '15', description: 'Arbeid Werk Leren BBL', urensoort: 10, tarief: 'F010', tariefsoort: '', type: 'Werk' },
  { code: '16', description: 'HR gesprek', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '17', description: 'Teamoverleg', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '18', description: 'Vergadering', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '21', description: 'Verlof (onbetaald)', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '22', description: 'Verlof (betaald)', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '23', description: 'ZorgVerlof (betaald 70%)', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '25', description: 'Nationale Feestdagen', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '30', description: 'Dokter/tandarts/ziekenhuis', urensoort: 10, tarief: 'F003', tariefsoort: 'STD', type: 'Verlof' },
  { code: '35', description: 'Ziek', urensoort: 10, tarief: 'F003', tariefsoort: 'STD', type: 'Verlof' },
  { code: '50', description: 'Arbeid extern laag / ZZP inlener', urensoort: 1, tarief: 'F003', tariefsoort: 'NUL', type: 'Werk' },
  { code: '60', description: 'Test werkzaamheden', urensoort: 1, tarief: 'F001', tariefsoort: '', type: 'Werk' },
  { code: '70', description: 'Tekenwerkzaamheden', urensoort: 1, tarief: 'F001', tariefsoort: '', type: 'Werk' },
  { code: '85', description: 'Bedrijfsbus', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
  { code: '99', description: 'Uitleen vestiging', urensoort: 10, tarief: 'F003', tariefsoort: '', type: 'Werk' },
];

const BY_CODE = new Map(ACTIVITY_CODES.map(a => [a.code, a]));

export const findActivityCode = (code: string) => BY_CODE.get(code);

export const isProjectActivity = (code: string) => BY_CODE.get(code)?.urensoort === 1;
