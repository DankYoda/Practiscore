import { Iri } from '../core/api/json-ld';
import { Club } from './club';

export interface Gathering {
  id: string;
  address: string;
  state: string;
  city: string;
  country: string;
  latitude?: number | null;
  longitude?: number | null;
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
  checkInTime?: string | null;
  gearList?: string | null;
  rangeRules?: string | null;
  matchBookUrl?: string | null;
  stageBriefings?: string | null;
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
  latitude?: number | null;
  longitude?: number | null;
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
  checkInTime?: string | null;
  gearList?: string | null;
  rangeRules?: string | null;
  matchBookUrl?: string | null;
  stageBriefings?: string | null;
  waiver: string;
  eventType: string;
  matchType: string;
}
