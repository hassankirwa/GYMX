import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cancelMemberBooking as cancelMemberBookingApi, createMemberBooking as createMemberBookingApi, createMemberMembership as createMemberMembershipApi, fetchCatalogFacilities, fetchCatalogSchedule, fetchCatalogTrainers, getMemberState, memberLogin, memberRegister } from '@/lib/gymx-api';
import { CLASSES, CLUBS, TRAINERS, Club, GymxClass, Trainer, getMembershipPlan, getMembershipTier, MembershipTier } from '@/data/gymx';

export type Booking = { id: string; classId: string; bookedAt: string };
export type HealthProgress = { weight: string; waist: string; photoUri: string | null };
export type MemberProfile = { firstName: string; lastName: string; email: string; locationLabel: string; locationSource: 'device' | 'manual' | null; membershipTier: MembershipTier };
export type GymMembership = { id: string; clubId: string; planId: string; tier: Exclude<MembershipTier, 'guest'>; status: 'active' | 'pending' | 'cancelled'; purchasedAt: string; nextBilling: string };
export type PaymentRecord = { id: string; title: string; clubName: string; amount: string; status: 'paid' | 'pending' | 'failed'; createdAt: string; kind: 'membership' | 'class' };
export type CheckoutIntent = { kind: 'membership' | 'class'; clubId?: string; planId?: string; classId?: string };
export type GymActionResult = { status: 'confirmed' | 'unavailable' | 'offline'; message: string };
type ClassPayment = Pick<PaymentRecord, 'title' | 'clubName' | 'amount'>;

type GymxContextValue = {
  bookings: Booking[];
  classSpots: Record<string, number>;
  favorites: string[];
  savedOffers: string[];
  weekOffers: string[];
  programReservations: string[];
  rewardPoints: number;
  redeemedRewards: string[];
  healthProgress: HealthProgress;
  member: MemberProfile;
  selectedClubId: string | null;
  gymMemberships: GymMembership[];
  paymentHistory: PaymentRecord[];
  onboardingComplete: boolean;
  pendingCheckout: CheckoutIntent | null;
  isHydrated: boolean;
  isSyncing: boolean;
  isGymStateCurrent: boolean;
  lastSyncedAt: string | null;
  isBooked: (classId: string) => boolean;
  availableSpots: (classId: string) => number;
  isProgramReserved: (programId: string) => boolean;
  bookClass: (classId: string, payment?: ClassPayment) => Promise<GymActionResult>;
  cancelBooking: (bookingId: string) => Promise<GymActionResult>;
  refreshMemberState: () => Promise<GymMembership[] | null>;
  reserveProgram: (programId: string) => void;
  redeemReward: (rewardId: string, cost: number) => boolean;
  saveHealthProgress: (progress: HealthProgress) => void;
  toggleFavorite: (clubId: string) => void;
  isOfferSaved: (offerId: string) => boolean;
  toggleSavedOffer: (offerId: string) => void;
  isOfferInWeek: (offerId: string) => boolean;
  addOfferToWeek: (offerId: string) => void;
  removeOfferFromWeek: (offerId: string) => void;
  clubs: Club[];
  classes: GymxClass[];
  trainers: Trainer[];
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;
  createMember: (profile: Pick<MemberProfile, 'firstName' | 'lastName' | 'email'>, password: string) => Promise<string | null>;
  signInMember: (email: string, password: string) => Promise<string | null>;
  setMemberLocation: (locationLabel: string, source: MemberProfile['locationSource']) => void;
  setSelectedClub: (clubId: string) => void;
  membershipForClub: (clubId: string) => GymMembership | undefined;
  accessMembershipForClub: (clubId: string) => GymMembership | undefined;
  hasMembership: (clubId: string) => boolean;
  addMembership: (clubId: string, planId: string, tier: Exclude<MembershipTier, 'guest'>, amount: string, clubName: string, planName: string) => Promise<GymActionResult>;
  setPendingCheckout: (intent: CheckoutIntent | null) => void;
};

const STORAGE_KEY = '@gymx/member-state';
const initialBookings: Booking[] = [];
const initialClassSpots = Object.fromEntries(CLASSES.map((item) => [item.id, item.spots]));
const initialHealth: HealthProgress = { weight: '74.5', waist: '81', photoUri: null };
const initialMember: MemberProfile = { firstName: '', lastName: '', email: '', locationLabel: '', locationSource: null, membershipTier: 'guest' };
const initialMemberships: GymMembership[] = [];
const initialPayments: PaymentRecord[] = [];
const GymxContext = createContext<GymxContextValue | null>(null);

function normalizeMembership(membership: GymMembership): GymMembership {
  return { ...membership, tier: getMembershipTier(membership.clubId, membership.planId, membership.tier) };
}

export function findAccessMembershipForClub(memberships: GymMembership[], clubId: string): GymMembership | undefined {
  return memberships.find((membership) => membership.clubId === clubId && membership.status === 'active')
    ?? memberships.find((membership) => membership.status === 'active' && getMembershipPlan(membership.clubId, membership.planId)?.crossClubAccess);
}

function memberEmailIsReady(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function paymentDateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Today';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function GymxProvider({ children }: { children: React.ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [classSpots, setClassSpots] = useState<Record<string, number>>(initialClassSpots);
  const [favorites, setFavorites] = useState<string[]>(['westlands']);
  const [savedOffers, setSavedOffers] = useState<string[]>([]);
  const [weekOffers, setWeekOffers] = useState<string[]>([]);
  const [programReservations, setProgramReservations] = useState<string[]>([]);
  const [rewardPoints, setRewardPoints] = useState(0);
  const [redeemedRewards, setRedeemedRewards] = useState<string[]>([]);
  const [healthProgress, setHealthProgress] = useState<HealthProgress>(initialHealth);
  const [member, setMember] = useState<MemberProfile>(initialMember);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [gymMemberships, setGymMemberships] = useState<GymMembership[]>(initialMemberships);
  const [paymentHistory, setPaymentHistory] = useState<PaymentRecord[]>(initialPayments);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState<CheckoutIntent | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const serverEnabled = isHydrated && onboardingComplete && memberEmailIsReady(member.email);
  const queryEmail = member.email.trim().toLowerCase() || 'member@example.invalid';
  const [memberState, setMemberState] = useState<Awaited<ReturnType<typeof getMemberState>> | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [clubs, setClubs] = useState<Club[]>(CLUBS);
  const [classes, setClasses] = useState<GymxClass[]>(CLASSES);
  const [trainers, setTrainers] = useState<Trainer[]>(TRAINERS);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!active || !value) return;
        try {
          const parsed = JSON.parse(value) as Partial<Pick<GymxContextValue, 'bookings' | 'classSpots' | 'favorites' | 'savedOffers' | 'weekOffers' | 'programReservations' | 'rewardPoints' | 'redeemedRewards' | 'healthProgress' | 'member' | 'selectedClubId' | 'gymMemberships' | 'paymentHistory' | 'onboardingComplete'>>;
          if (parsed.bookings) setBookings(parsed.bookings);
          if (parsed.classSpots) setClassSpots(parsed.classSpots);
          if (parsed.favorites) setFavorites(parsed.favorites);
          if (parsed.savedOffers) setSavedOffers(parsed.savedOffers);
          if (parsed.weekOffers) setWeekOffers(parsed.weekOffers);
          if (parsed.programReservations) setProgramReservations(parsed.programReservations);
          if (typeof parsed.rewardPoints === 'number') setRewardPoints(parsed.rewardPoints);
          if (parsed.redeemedRewards) setRedeemedRewards(parsed.redeemedRewards);
          if (parsed.healthProgress) setHealthProgress(parsed.healthProgress);
          const normalizedMemberships = parsed.gymMemberships?.map((membership) => normalizeMembership({
            ...membership,
            tier: membership.tier ?? 'standard',
          }));
          if (normalizedMemberships) setGymMemberships(normalizedMemberships);
          if (parsed.member) setMember({ ...initialMember, ...parsed.member, membershipTier: parsed.member.membershipTier ?? normalizedMemberships?.find((membership) => membership.status === 'active')?.tier ?? 'guest' });
          if (parsed.selectedClubId) setSelectedClubId(parsed.selectedClubId);
          else if (normalizedMemberships?.find((membership) => membership.status === 'active')) setSelectedClubId(normalizedMemberships.find((membership) => membership.status === 'active')?.clubId ?? null);
          if (parsed.paymentHistory) setPaymentHistory(parsed.paymentHistory);
          if (typeof parsed.onboardingComplete === 'boolean') setOnboardingComplete(parsed.onboardingComplete);
        } catch {
          // Keep the local prototype state available until the server can reconcile it.
        }
      })
      .finally(() => { if (active) setIsHydrated(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (isHydrated) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ bookings, classSpots, favorites, savedOffers, weekOffers, programReservations, rewardPoints, redeemedRewards, healthProgress, member, selectedClubId, gymMemberships, paymentHistory, onboardingComplete })).catch(() => undefined);
    }
  }, [bookings, classSpots, favorites, savedOffers, weekOffers, programReservations, rewardPoints, redeemedRewards, healthProgress, member, selectedClubId, gymMemberships, paymentHistory, onboardingComplete, isHydrated]);

  const applyMemberState = useCallback((state: Awaited<ReturnType<typeof getMemberState>>): GymMembership[] => {
    const syncedMemberships = state.memberships.map((item) => normalizeMembership({
      id: item.id,
      clubId: item.clubId,
      planId: item.planId,
      tier: item.tier,
      status: item.status,
      purchasedAt: item.purchasedAt,
      nextBilling: item.nextBilling,
    }));
    setClassSpots(Object.fromEntries(state.availability.map((item) => [item.classId, item.availableSpots])));
    setBookings(state.bookings.map((item) => ({ id: item.id, classId: item.classId, bookedAt: item.bookedAt })));
    setGymMemberships(syncedMemberships);
    setPaymentHistory(state.payments.map((item) => ({
      id: item.id,
      title: item.title,
      clubName: item.clubName,
      amount: item.amount,
      status: item.status,
      createdAt: paymentDateLabel(item.createdAt),
      kind: item.kind,
    })));
    const activeMembership = syncedMemberships.find((item) => item.status === 'active');
    setMember((current) => current.membershipTier === (activeMembership?.tier ?? 'guest') ? current : { ...current, membershipTier: activeMembership?.tier ?? 'guest' });
    return syncedMemberships;
  }, []);

  useEffect(() => {
    if (memberState) applyMemberState(memberState);
  }, [applyMemberState, memberState]);

  const refreshMemberState = useCallback(async () => {
    if (!serverEnabled) return null;
    setIsSyncing(true);
    try {
      const result = await getMemberState();
      setMemberState(result);
      return applyMemberState(result);
    } catch {
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [applyMemberState, serverEnabled]);

  useEffect(() => {
    if (serverEnabled) void refreshMemberState();
  }, [refreshMemberState, serverEnabled]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && serverEnabled) void refreshMemberState();
    });
    return () => subscription.remove();
  }, [refreshMemberState, serverEnabled]);

  const isBooked = useCallback((classId: string) => bookings.some((booking) => booking.classId === classId), [bookings]);
  const availableSpots = useCallback((classId: string) => classSpots[classId] ?? 0, [classSpots]);
  const isProgramReserved = useCallback((programId: string) => programReservations.includes(programId), [programReservations]);
  const bookClass = useCallback(async (classId: string, payment?: ClassPayment): Promise<GymActionResult> => {
    if (!serverEnabled) return { status: 'offline', message: 'Connect to the gym to confirm this reservation.' };
    try {
      const result = await createMemberBookingApi(classId, { title: payment?.title, clubName: payment?.clubName, amount: payment?.amount }) as { status: GymActionResult['status']; message: string };
      await refreshMemberState();
      return { status: result.status, message: result.message };
    } catch {
      await refreshMemberState();
      return { status: 'unavailable', message: 'The gym could not confirm this reservation. Please try again.' };
    }
  }, [refreshMemberState, serverEnabled]);
  const cancelBooking = useCallback(async (bookingId: string): Promise<GymActionResult> => {
    if (!serverEnabled) return { status: 'offline', message: 'Connect to the gym to cancel this reservation.' };
    try {
      const result = await cancelMemberBookingApi(bookingId) as { status: string; message: string };
      await refreshMemberState();
      return { status: result.status === 'cancelled' ? 'confirmed' : 'unavailable', message: result.message };
    } catch {
      await refreshMemberState();
      return { status: 'unavailable', message: 'The gym could not confirm this cancellation. Please try again.' };
    }
  }, [refreshMemberState, serverEnabled]);
  const reserveProgram = useCallback((programId: string) => setProgramReservations((current) => current.includes(programId) ? current : [...current, programId]), []);
  const redeemReward = useCallback((rewardId: string, cost: number) => {
    if (redeemedRewards.includes(rewardId) || rewardPoints < cost) return false;
    setRewardPoints((current) => current - cost);
    setRedeemedRewards((current) => [...current, rewardId]);
    return true;
  }, [redeemedRewards, rewardPoints]);
  const saveHealthProgress = useCallback((progress: HealthProgress) => setHealthProgress(progress), []);
  const toggleFavorite = useCallback((clubId: string) => setFavorites((current) => current.includes(clubId) ? current.filter((id) => id !== clubId) : [...current, clubId]), []);
  const isOfferSaved = useCallback((offerId: string) => savedOffers.includes(offerId), [savedOffers]);
  const toggleSavedOffer = useCallback((offerId: string) => setSavedOffers((current) => current.includes(offerId) ? current.filter((id) => id !== offerId) : [...current, offerId]), []);
  const isOfferInWeek = useCallback((offerId: string) => weekOffers.includes(offerId), [weekOffers]);
  const addOfferToWeek = useCallback((offerId: string) => setWeekOffers((current) => current.includes(offerId) ? current : [...current, offerId]), []);
  const removeOfferFromWeek = useCallback((offerId: string) => setWeekOffers((current) => current.filter((id) => id !== offerId)), []);
  const refreshCatalog = useCallback(async () => {
    try {
      const [facilityRows, trainerRows] = await Promise.all([fetchCatalogFacilities(), fetchCatalogTrainers()]);
      const schedules = await Promise.all(facilityRows.map((facility) => fetchCatalogSchedule(facility.slug).catch(() => null)));
      setClubs(facilityRows.map((row) => {
        const local = CLUBS.find((club) => club.id === row.slug || club.id === row.id);
        const percent = row.capacity ? Math.round((Number(row.occupancy ?? 0) / row.capacity) * 100) : 0;
        return {
          ...(local ?? {
            id: row.slug,
            name: row.name,
            location: row.location,
            distance: '',
            imageKey: 'hero' as const,
            rating: '4.8',
            accent: row.city ?? 'Nairobi',
            category: 'Training',
            description: row.location,
            amenities: [],
            status: 'Open' as const,
            statusDetail: '',
            occupancy: percent,
            memberships: [],
          }),
          id: row.slug,
          name: row.name,
          location: row.location,
          occupancy: percent || local?.occupancy ?? 0,
          status: percent >= 80 ? 'Busy' : 'Open',
          statusDetail: percent >= 80 ? `Busy floor · ${percent}% occupancy` : `Moderate floor · ${percent}% occupancy`,
        };
      }));
      const liveClasses = schedules.flatMap((schedule, index) => {
        if (!schedule) return [];
        const clubId = facilityRows[index]?.slug ?? schedule.facility.id;
        return schedule.classes.map((item, classIndex) => {
          const local = CLASSES.find((cls) => cls.id === item.id);
          return {
            ...(local ?? {
              id: item.id,
              title: item.title,
              category: item.category,
              level: 'All levels',
              date: 'Today',
              dateShort: 'Today',
              time: '07:00',
              duration: '1 hour',
              coach: item.coach,
              room: 'Studio',
              price: item.price,
              addonPrice: item.addonPrice ?? undefined,
              guestPrice: item.guestPrice ?? undefined,
              classType: item.classType === 'addon' ? 'addon' as const : 'included' as const,
              spots: item.spots,
              color: (['lime', 'blue', 'gold'] as const)[classIndex % 3],
              imageKey: 'hero' as const,
              clubId,
            }),
            id: item.id,
            title: item.title,
            category: item.category,
            coach: item.coach,
            price: item.price,
            spots: item.spots,
            clubId,
          };
        });
      });
      if (liveClasses.length) {
        setClasses(liveClasses);
        setClassSpots((current) => ({ ...current, ...Object.fromEntries(liveClasses.map((item) => [item.id, item.spots])) }));
      }
      setTrainers(trainerRows.map((row) => {
        const local = TRAINERS.find((trainer) => trainer.name === row.name);
        return {
          ...(local ?? {
            id: row.id,
            name: row.name,
            specialty: row.specialty,
            club: 'GYMX',
            clubId: clubs[0]?.id ?? 'westlands',
            nextSession: 'See timetable',
            imageKey: 'hero' as const,
            bio: row.bio ?? '',
          }),
          id: local?.id ?? row.id,
          name: row.name,
          specialty: row.specialty,
          bio: row.bio ?? local?.bio ?? '',
        };
      }));
      setCatalogError(null);
    } catch {
      setCatalogError('Live gym listings are unavailable. Showing saved clubs instead.');
    }
  }, []);
  useEffect(() => {
    if (isHydrated) void refreshCatalog();
  }, [isHydrated, refreshCatalog]);
  const createMember = useCallback(async (profile: Pick<MemberProfile, 'firstName' | 'lastName' | 'email'>, password: string) => {
    const email = profile.email.trim().toLowerCase();
    try {
      const result = await memberRegister(profile.firstName, profile.lastName, email, password);
      setMember((current) => ({ ...current, ...profile, email, firstName: result.user.name.split(' ')[0] || profile.firstName }));
      setOnboardingComplete(true);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : 'We could not create that member account.';
    }
  }, []);
  const signInMember = useCallback(async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    try {
      const result = await memberLogin(normalized, password);
      const [firstName, ...rest] = result.user.name.split(' ');
      setMember((current) => ({ ...current, firstName: firstName || 'Member', lastName: rest.join(' '), email: normalized }));
      setOnboardingComplete(true);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : 'That email or password is not correct.';
    }
  }, []);
  const setMemberLocation = useCallback((locationLabel: string, source: MemberProfile['locationSource']) => setMember((current) => ({ ...current, locationLabel, locationSource: source })), []);
  const setSelectedClub = useCallback((clubId: string) => setSelectedClubId(clubId), []);
  const membershipForClub = useCallback((clubId: string) => gymMemberships.find((membership) => membership.clubId === clubId && membership.status === 'active'), [gymMemberships]);
  const accessMembershipForClub = useCallback((clubId: string) => findAccessMembershipForClub(gymMemberships, clubId), [gymMemberships]);
  const hasMembership = useCallback((clubId: string) => gymMemberships.some((membership) => membership.clubId === clubId && membership.status === 'active'), [gymMemberships]);
  const addMembership = useCallback(async (clubId: string, planId: string, tier: Exclude<MembershipTier, 'guest'>, amount: string, clubName: string, planName: string): Promise<GymActionResult> => {
    if (!serverEnabled) return { status: 'offline', message: 'Connect to the gym to confirm this membership.' };
    try {
      await createMemberMembershipApi({ clubId, planId, tier, amount, clubName, planName });
      await refreshMemberState();
      setSelectedClubId(clubId);
      return { status: 'confirmed', message: `Your membership with ${clubName} is confirmed.` };
    } catch {
      await refreshMemberState();
      return { status: 'unavailable', message: 'The gym could not confirm this membership. Please try again.' };
    }
  }, [refreshMemberState, serverEnabled]);

  const value = useMemo(() => ({
    bookings, classSpots, favorites, savedOffers, weekOffers, programReservations, rewardPoints, redeemedRewards, healthProgress, member, selectedClubId, gymMemberships, paymentHistory, onboardingComplete, pendingCheckout, isHydrated,
    isSyncing,
    isGymStateCurrent: serverEnabled && !!memberState,
    lastSyncedAt: serverEnabled && memberState ? memberState.syncedAt ?? null : null,
    clubs, classes, trainers, catalogError, refreshCatalog,
    isBooked, availableSpots, isProgramReserved, bookClass, cancelBooking, refreshMemberState, reserveProgram, redeemReward, saveHealthProgress, toggleFavorite, isOfferSaved, toggleSavedOffer, isOfferInWeek, addOfferToWeek, removeOfferFromWeek, createMember, signInMember, setMemberLocation, setSelectedClub, membershipForClub, accessMembershipForClub, hasMembership, addMembership, setPendingCheckout,
  }), [bookings, classSpots, favorites, savedOffers, weekOffers, programReservations, rewardPoints, redeemedRewards, healthProgress, member, selectedClubId, gymMemberships, paymentHistory, onboardingComplete, pendingCheckout, isHydrated, serverEnabled, isSyncing, memberState, clubs, classes, trainers, catalogError, refreshCatalog, isBooked, availableSpots, isProgramReserved, bookClass, cancelBooking, refreshMemberState, reserveProgram, redeemReward, saveHealthProgress, toggleFavorite, isOfferSaved, toggleSavedOffer, isOfferInWeek, addOfferToWeek, removeOfferFromWeek, createMember, signInMember, setMemberLocation, setSelectedClub, membershipForClub, accessMembershipForClub, hasMembership, addMembership]);

  return <GymxContext.Provider value={value}>{children}</GymxContext.Provider>;
}

export function useGymx() {
  const context = useContext(GymxContext);
  if (!context) throw new Error('useGymx must be used inside GymxProvider');
  return context;
}