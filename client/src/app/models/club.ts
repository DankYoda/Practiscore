export interface Club {
  id: string;
  name: string;
  email: string;
  address: string;
  socials: string;
  website: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface ClubPatchInput {
  name: string;
  email: string;
  address: string;
  socials: string;
  website: string;
  latitude?: number | null;
  longitude?: number | null;
}
