// ============================================================
// src/fixtures.js: sample studio / client / bank data. Edit this to make it yours.
//
// Everything here is invented (studio, client, project, bank account)
// so the shared template carries no real business's identity. When you
// use this yourself, swap in your own details in your own copy. Just
// keep whatever you commit to a public repo fictional.
// ============================================================

export const STUDIO = {
  name: 'Northlight Studio',
  regNo: '001234567-X',
  tagline: 'Film & Video Production · Malaysia',
  address: 'No. 8, Jalan Studio Kreatif, Bandar Utama, 47800 Petaling Jaya, Selangor, Malaysia',
};

export const BANK = {
  bank: 'Maybank',
  accountName: 'NORTHLIGHT STUDIO',
  accountNumber: '5142 4453 9911',
};

export const SEED_CLIENT = {
  recordId: 'demo-client-aurora-events',
  name: 'Aurora Events Sdn Bhd',
  pic: 'Farah binti Rahman',
  email: 'farah.rahman@auroraevents.my',
  phone: '',
  address: '',
  addressLine1: '',
  addressLine2: '',
  postalCode: '',
  city: 'Kuala Lumpur',
  state: '14 - WP Kuala Lumpur',
  country: 'MYS - Malaysia',
  regNo: '',
  tin: '',
  sst: '',
};

export const SEED_PROJECT = {
  recordId: 'demo-project-pc0042',
  clientRecordId: SEED_CLIENT.recordId,
  name: 'Corporate Brand Film 2026',
  code: 'PC0042',
  description: 'Principal photography, edit, colour pass, and delivery for the corporate brand film.',
};

// A seed historical invoice (INV-2026-0041) is assumed to already exist in
// the live Base, provisioned separately. In demo/stub mode we mirror that
// assumption here so the next-number logic naturally lands on INV-2026-0042.
export const SEED_LAST_INVOICE_NUMBER = 'INV-2026-0041';

export const MALAYSIAN_STATES = [
  { value: '', label: '— select state —' },
  { value: '01 - Johor', label: '01 - Johor' },
  { value: '02 - Kedah', label: '02 - Kedah' },
  { value: '03 - Kelantan', label: '03 - Kelantan' },
  { value: '04 - Melaka', label: '04 - Melaka' },
  { value: '05 - Negeri Sembilan', label: '05 - Negeri Sembilan' },
  { value: '06 - Pahang', label: '06 - Pahang' },
  { value: '07 - Pulau Pinang', label: '07 - Pulau Pinang' },
  { value: '08 - Perak', label: '08 - Perak' },
  { value: '09 - Perlis', label: '09 - Perlis' },
  { value: '10 - Selangor', label: '10 - Selangor' },
  { value: '11 - Terengganu', label: '11 - Terengganu' },
  { value: '12 - Sabah', label: '12 - Sabah' },
  { value: '13 - Sarawak', label: '13 - Sarawak' },
  { value: '14 - WP Kuala Lumpur', label: '14 - WP Kuala Lumpur' },
  { value: '15 - WP Labuan', label: '15 - WP Labuan' },
  { value: '16 - WP Putrajaya', label: '16 - WP Putrajaya' },
  { value: '17 - N/A (Overseas)', label: '17 - N/A (Overseas)' },
];

export const COUNTRIES = [
  { value: 'MYS - Malaysia', label: 'MYS - Malaysia' },
  { value: 'SGP - Singapore', label: 'SGP - Singapore' },
  { value: 'USA - United States', label: 'USA - United States' },
  { value: 'GBR - United Kingdom', label: 'GBR - United Kingdom' },
  { value: 'AUS - Australia', label: 'AUS - Australia' },
  { value: 'CHN - China', label: 'CHN - China' },
  { value: 'JPN - Japan', label: 'JPN - Japan' },
  { value: 'IND - India', label: 'IND - India' },
  { value: 'IDN - Indonesia', label: 'IDN - Indonesia' },
  { value: 'THA - Thailand', label: 'THA - Thailand' },
  { value: 'OTH - Other', label: 'OTH - Other' },
];
