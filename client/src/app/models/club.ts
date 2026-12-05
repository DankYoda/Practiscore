export interface Club {
  id: string;
  name: string;
  email: string;
  address: string;
  socials: string;
  website: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  contactName?: string | null;
  directions?: string | null;
  rangeRules?: string | null;
}

export interface ClubPatchInput {
  name: string;
  email: string;
  address: string;
  socials: string;
  website: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  contactName?: string | null;
  directions?: string | null;
  rangeRules?: string | null;
}
