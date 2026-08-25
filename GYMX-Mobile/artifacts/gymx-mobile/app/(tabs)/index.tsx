import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader, ClassCard, ClubCard, EmptyState, Icon, Page, PrimaryButton, SectionHeading, ServiceTile, StatCard, uiStyles } from '@/components/GymxUI';
import { CLUBS, SERVICES, getClass, getClassAccess, getClassesForClub, getClub } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function HomeScreen() {
  const router = useRouter();
  const colors = useColors();
  const { bookings, favorites, toggleFavorite, gymMemberships, member, selectedClubId, accessMembershipForClub, availableSpots, isBooked } = useGymx();
  const activeMemberships = gymMemberships.filter((membership) => membership.status === 'active');
  const selectedMembership = selectedClubId ? accessMembershipForClub(selectedClubId) ?? activeMemberships[0] : activeMemberships[0];
  if (!selectedMembership) return <MarketplaceHome />;
  const club = getClub(selectedClubId && accessMembershipForClub(selectedClubId) ? selectedClubId : selectedMembership.clubId);
  const membershipClub = getClub(selectedMembership.clubId);
  const plan = membershipClub.memberships.find((item) => item.id === selectedMembership.planId) ?? membershipClub.memberships[0];
  const tier = selectedMembership.tier ?? plan.tier;
  const clubClasses = getClassesForClub(club.id);
  const nextBooking = bookings.map((booking) => getClass(booking.classId)).find((item) => item.clubId === club.id);
  const greeting = member.firstName ? `Welcome back, ${member.firstName}.` : 'Welcome back.';

  return <Page>
    <AppHeader subtitle={club.location} onProfile={() => router.push('/profile')} />
    <View style={[styles.memberHero, { backgroundColor: colors.foreground }]}>
      <View style={styles.heroTop}><Text style={[styles.kicker, { color: colors.primary }]}>DAILY MEMBER HUB</Text><Pressable testID="switch-member-gym" onPress={() => router.push('/locations')} style={[styles.switchGym, { backgroundColor: colors.foregroundSoft }]}><Icon name="map-pin" size={13} color={colors.primary} /><Text style={[styles.switchGymText, { color: colors.background }]}>Switch gym</Text></Pressable></View>
      <Text style={[styles.memberGreeting, { color: colors.background }]}>{greeting}</Text>
      <Text style={[styles.memberClub, { color: colors.foregroundMuted }]}>{club.name} · {plan.name}</Text>
      <View style={[styles.memberStatus, { backgroundColor: colors.primary }]}><Icon name="check-circle" size={14} color={colors.foreground} /><Text style={[styles.memberStatusText, { color: colors.foreground }]}>{tier === 'vip' ? 'VIP access active' : 'Standard access active'}</Text></View>
    </View>
    <View style={styles.statsRow}><StatCard value={String(bookings.filter((booking) => getClass(booking.classId).clubId === club.id).length)} label="classes booked" accent /><StatCard value={tier === 'vip' ? 'VIP' : 'Standard'} label="your membership tier" /></View>
    <SectionHeading label="Your next class" action="Timetable" onAction={() => router.push('/schedule')} />
    {nextBooking ? <ClassCard item={nextBooking} booked access={getClassAccess(nextBooking, tier)} spots={availableSpots(nextBooking.id)} onPress={() => router.push('/class/' + nextBooking.id)} /> : <View style={[styles.emptyNext, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><View style={{ flex: 1 }}><Text style={[styles.emptyNextTitle, { color: colors.foreground }]}>Your next session is waiting</Text><Text style={[styles.emptyNextCopy, { color: colors.mutedForeground }]}>Browse {club.name}'s timetable and reserve a spot that fits today.</Text></View><Pressable testID="member-book-class" onPress={() => router.push('/schedule')} style={[styles.roundAction, { backgroundColor: colors.primary }]}><Icon name="arrow-right" size={17} color={colors.foreground} /></Pressable></View>}
    <SectionHeading label="Quick actions" />
    <View style={uiStyles.serviceGrid}>{SERVICES.filter((service) => ['timetable', 'access', 'membership', 'progress'].includes(service.id)).map((service) => <ServiceTile key={service.id} service={service} onPress={() => router.push(service.route)} />)}</View>
    <SectionHeading label={`${club.name} schedule`} action="See all" onAction={() => router.push('/schedule')} />
    {clubClasses.slice(0, 3).map((item) => <ClassCard key={item.id} item={item} access={getClassAccess(item, tier)} booked={isBooked(item.id)} spots={availableSpots(item.id)} onPress={() => router.push('/class/' + item.id)} />)}
    <View style={[styles.memberNote, { backgroundColor: colors.primarySoft }]}><Icon name="check-circle" size={16} color={colors.foreground} /><Text style={[styles.memberNoteText, { color: colors.foreground }]}>Included classes are ready to book. Specialty sessions are included for VIP members and discounted for standard members.</Text></View>
  </Page>;
}

function MarketplaceHome() {
  const router = useRouter();
  const colors = useColors();
  const { favorites, toggleFavorite, member } = useGymx();
  return <Page>
    <AppHeader subtitle={member.locationLabel ? `Discover near ${member.locationLabel}` : 'Your local fitness marketplace'} onProfile={() => router.push('/profile')} />
    <View style={[styles.marketHero, { backgroundColor: colors.foreground }]}>
      <Text style={[styles.kicker, { color: colors.primary }]}>LOCAL FITNESS, ON YOUR TERMS</Text>
      <Text style={[styles.marketTitle, { color: colors.background }]}>Find a gym{'\n'}that fits <Text style={{ color: colors.plum, fontStyle: 'italic' }}>life.</Text></Text>
      <Text style={[styles.marketCopy, { color: colors.foregroundMuted }]}>Explore nearby clubs first. Compare the place, the plans, and the schedule before you become a member.</Text>
      <PrimaryButton testID="home-find-location" label="Find a location" icon="map-pin" onPress={() => router.push('/locations')} />
    </View>
    <View style={styles.statsRow}><StatCard value={String(CLUBS.length)} label="local clubs to explore" accent /><StatCard value={member.locationLabel ? 'Near you' : 'Any area'} label="your discovery area" /></View>
    <SectionHeading label="Start nearby" action="Find all locations" onAction={() => router.push('/locations')} />
    <Text style={[styles.discoveryCopy, { color: colors.mutedForeground }]}>Every club publishes its own memberships, session prices, availability, and cancellation terms.</Text>
    {CLUBS.map((club) => <ClubCard key={club.id} club={club} favorite={favorites.includes(club.id)} onFavorite={() => toggleFavorite(club.id)} onPress={() => router.push('/club/' + club.id)} />)}
    <SectionHeading label="How GYMX works" />
    <View style={[styles.marketNote, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><Icon name="map-pin" size={19} color={colors.primaryText} /><View style={{ flex: 1 }}><Text style={[styles.marketNoteTitle, { color: colors.foreground }]}>Choose your local gym when you are ready</Text><Text style={[styles.marketNoteCopy, { color: colors.mutedForeground }]}>You can browse freely. Create a member account only when you want to apply for a plan or book a drop-in class.</Text></View></View>
    <View style={{ marginTop: 15 }}><PrimaryButton label="Explore the marketplace" icon="arrow-right" variant="secondary" onPress={() => router.push('/explore')} /></View>
  </Page>;
}

const styles = {
  memberHero: { borderRadius: 21, padding: 19, minHeight: 225, justifyContent: 'flex-end' as const },
  heroTop: { position: 'absolute' as const, left: 19, right: 19, top: 19, flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const },
  kicker: { fontSize: 9, fontWeight: '800' as const, letterSpacing: 1.2 },
  switchGym: { minHeight: 31, borderRadius: 11, paddingHorizontal: 9, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4 },
  switchGymText: { fontSize: 9, fontWeight: '700' as const },
  memberGreeting: { fontSize: 30, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -1 },
  memberClub: { fontSize: 12, marginTop: 8 },
  memberStatus: { alignSelf: 'flex-start' as const, marginTop: 17, minHeight: 32, borderRadius: 10, paddingHorizontal: 10, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5 },
  memberStatusText: { fontSize: 10, fontWeight: '800' as const },
  statsRow: { flexDirection: 'row' as const, gap: 10, marginTop: 13 },
  emptyNext: { minHeight: 92, borderRadius: 17, borderWidth: 1, padding: 14, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  emptyNextTitle: { fontSize: 14, fontWeight: '700' as const },
  emptyNextCopy: { fontSize: 11, lineHeight: 16, marginTop: 5 },
  roundAction: { width: 40, height: 40, borderRadius: 20, alignItems: 'center' as const, justifyContent: 'center' as const },
  memberNote: { borderRadius: 16, padding: 13, marginTop: 8, flexDirection: 'row' as const, gap: 8, alignItems: 'flex-start' as const },
  memberNoteText: { flex: 1, fontSize: 11, lineHeight: 16, fontWeight: '600' as const },
  marketHero: { borderRadius: 21, padding: 19, minHeight: 284, justifyContent: 'flex-end' as const },
  marketTitle: { fontSize: 41, lineHeight: 40, fontWeight: '700' as const, letterSpacing: -1.8, marginTop: 15 },
  marketCopy: { fontSize: 12, lineHeight: 18, marginTop: 13, marginBottom: 18, maxWidth: 304 },
  discoveryCopy: { fontSize: 12, lineHeight: 18, marginTop: -5, marginBottom: 13 },
  marketNote: { borderRadius: 18, borderWidth: 1, padding: 15, flexDirection: 'row' as const, gap: 10, alignItems: 'flex-start' as const },
  marketNoteTitle: { fontSize: 13, fontWeight: '700' as const },
  marketNoteCopy: { fontSize: 11, lineHeight: 16, marginTop: 5 },
};