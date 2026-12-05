import { fromApiDate } from '../../core/api/api-date';
import { relationId } from '../../core/api/json-ld';
import { Club } from '../../models/club';
import { Gathering } from '../../models/gathering';
import { Registration } from '../../models/registration';
import {
  getRegistrationStatus,
  isPastGathering,
  isRegistrationOpen,
  RegistrationStatus,
} from '../gatherings/gathering-discovery';

export interface RegisteredGatheringItem {
  registration: Registration;
  gathering: Gathering;
  clubName: string | null;
  countdown: string | null;
  status: RegistrationStatus | null;
}

export interface DiscoverableGatheringItem {
  gathering: Gathering;
  clubName: string | null;
  isRegistered: boolean;
  status: RegistrationStatus | null;
  countdown: string | null;
}

export interface DashboardSummary {
  upcomingRegistered: RegisteredGatheringItem[];
  pastRegistered: RegisteredGatheringItem[];
  homeClub: Club | null;
  followedClubs: Club[];
  followedClubsUpcoming: DiscoverableGatheringItem[];
  homeClubUpcoming: DiscoverableGatheringItem[];
  openToJoin: DiscoverableGatheringItem[];
  nextEventCountdown: string | null;
}

/** Whole calendar days from todayDay ("YYYY-MM-DD") to targetDay ("YYYY-MM-DD"). */
export function daysBetween(fromDay: string, toDay: string): number | null {
  const fromMs = Date.parse(`${fromDay}T00:00:00Z`);
  const toMs = Date.parse(`${toDay}T00:00:00Z`);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) {
    return null;
  }
  return Math.round((toMs - fromMs) / 86_400_000);
}

/** Human-friendly countdown label for an upcoming or in-progress gathering. */
export function formatCountdown(gathering: Gathering, todayDay: string): string | null {
  const startDay = fromApiDate(gathering.startDate);
  const endDay = fromApiDate(gathering.endDate) || startDay;
  if (!startDay) {
    return null;
  }
  if (endDay < todayDay) {
    return null;
  }
  if (todayDay >= startDay && todayDay <= endDay) {
    return startDay === todayDay ? 'Today' : 'In progress';
  }
  const diff = daysBetween(todayDay, startDay);
  if (diff === null || diff < 0) {
    return null;
  }
  if (diff === 1) {
    return 'Tomorrow';
  }
  return `In ${diff} days`;
}

/** Builds all derived sections for the signed-in shooter dashboard. */
export function buildDashboardSummary(
  gatherings: readonly Gathering[],
  registrations: readonly Registration[],
  clubs: readonly Club[],
  homeClubId: string | null,
  todayDay: string,
  followedClubIds: ReadonlySet<string> = new Set(),
): DashboardSummary {
  const clubById = new Map<string, Club>();
  for (const club of clubs) {
    clubById.set(club.id, club);
  }

  const gatheringById = new Map<string, Gathering>();
  for (const g of gatherings) {
    gatheringById.set(g.id, g);
  }

  const clubNameFor = (g: Gathering): string | null => {
    const id = relationId(g.club);
    return id ? (clubById.get(id)?.name ?? null) : null;
  };

  const registeredGatheringIds = new Set<string>();
  const upcomingRegistered: RegisteredGatheringItem[] = [];
  const pastRegistered: RegisteredGatheringItem[] = [];

  for (const registration of registrations) {
    const gatheringId = relationId(registration.gathering);
    if (!gatheringId) {
      continue;
    }
    registeredGatheringIds.add(gatheringId);
    const gathering = gatheringById.get(gatheringId);
    if (!gathering) {
      continue;
    }

    const item: RegisteredGatheringItem = {
      registration,
      gathering,
      clubName: clubNameFor(gathering),
      countdown: formatCountdown(gathering, todayDay),
      status: getRegistrationStatus(gathering, todayDay),
    };

    if (isPastGathering(gathering, todayDay)) {
      pastRegistered.push(item);
    } else {
      upcomingRegistered.push(item);
    }
  }

  upcomingRegistered.sort((a, b) => a.gathering.startDate.localeCompare(b.gathering.startDate));
  pastRegistered.sort((a, b) => b.gathering.startDate.localeCompare(a.gathering.startDate));

  const homeClub = homeClubId ? (clubById.get(homeClubId) ?? null) : null;

  const feedClubIds = new Set<string>(followedClubIds);
  if (homeClubId) {
    feedClubIds.add(homeClubId);
  }

  const followedClubs: Club[] = Array.from(feedClubIds)
    .map((id) => clubById.get(id))
    .filter((club): club is Club => Boolean(club))
    .sort((a, b) => a.name.localeCompare(b.name));

  const homeClubUpcoming: DiscoverableGatheringItem[] = homeClubId
    ? gatherings
        .filter((g) => relationId(g.club) === homeClubId && !isPastGathering(g, todayDay))
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .map((gathering) => ({
          gathering,
          clubName: homeClub?.name ?? null,
          isRegistered: registeredGatheringIds.has(gathering.id),
          status: getRegistrationStatus(gathering, todayDay),
          countdown: formatCountdown(gathering, todayDay),
        }))
    : [];

  const followedClubsUpcoming: DiscoverableGatheringItem[] = feedClubIds.size
    ? gatherings
        .filter((g) => {
          const cid = relationId(g.club);
          return Boolean(cid && feedClubIds.has(cid)) && !isPastGathering(g, todayDay);
        })
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .map((gathering) => ({
          gathering,
          clubName: clubNameFor(gathering),
          isRegistered: registeredGatheringIds.has(gathering.id),
          status: getRegistrationStatus(gathering, todayDay),
          countdown: formatCountdown(gathering, todayDay),
        }))
    : [];

  const openToJoin: DiscoverableGatheringItem[] = gatherings
    .filter((g) => {
      if (registeredGatheringIds.has(g.id) || isPastGathering(g, todayDay)) {
        return false;
      }
      return isRegistrationOpen(getRegistrationStatus(g, todayDay));
    })
    .sort((a, b) => a.closeDate.localeCompare(b.closeDate) || a.startDate.localeCompare(b.startDate))
    .map((gathering) => ({
      gathering,
      clubName: clubNameFor(gathering),
      isRegistered: false,
      status: getRegistrationStatus(gathering, todayDay),
      countdown: formatCountdown(gathering, todayDay),
    }));

  return {
    upcomingRegistered,
    pastRegistered,
    homeClub,
    followedClubs,
    followedClubsUpcoming,
    homeClubUpcoming,
    openToJoin,
    nextEventCountdown: upcomingRegistered[0]?.countdown ?? null,
  };
}
