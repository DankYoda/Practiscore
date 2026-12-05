import { Iri } from '../core/api/json-ld';
import { Club } from './club';

export interface Gathering {
  id: string;
  address: string;
  state: string;
  city: string;
  country: string;
  description: string;
  openDate: string;
  closeDate: string;
  startDate: string;
  endDate: string;
  price: number;
  capacity?: number | null;
  squadCount?: number | null;
  squadCapacity?: number | null;
  roundCount?: number | null;
  matchLevel?: string | null;
  registrationCount?: number;
  waiver: string;
  eventType: string;
  matchType: string;
  club: Iri | Club;
}

export interface GatheringWriteInput {
  address: string;
  state: string;
  city: string;
  country: string;
  description: string;
  openDate: string;
  closeDate: string;
  startDate: string;
  endDate: string;
  price?: number;
  capacity?: number | null;
  squadCount?: number | null;
  squadCapacity?: number | null;
  roundCount?: number | null;
  matchLevel?: string | null;
  waiver: string;
  eventType: string;
  matchType: string;
}
