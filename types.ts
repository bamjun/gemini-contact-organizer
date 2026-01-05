
export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  position: string;
  address: string;
  timestamp: number;
  syncedAt?: number; // Timestamp of last successful sync to Google
}

export interface ExtractedContact {
  name: string;
  email: string;
  phone: string;
  company: string;
  position: string;
  address: string;
}

export enum ProcessingStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
  SYNCING = 'SYNCING'
}
