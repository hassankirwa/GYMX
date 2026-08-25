import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppHeader, ClassCard, ClubCard, EmptyState, Icon, MarketplaceOfferCard, Page, SearchField, SectionHeading, uiStyles } from '@/components/GymxUI';
import { CLASSES, CLUBS, MARKETPLACE_OFFERS, getClub } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

const goals = ['Get stronger', 'Move better', 'Meet my people', 'Just browse'] as const;
const filters = ['Local clubs', 'This week', 'Under KES 2,000', 'Saved offers'] as const;
type Goal = typeof goals[number];
type Filter = typeof filters[number] | null;

export default function ExploreScreen() {
  const router = useRouter();
  const colors = useColors();
  const { favorites, toggleFavorite, member, isBooked, availableSpots, savedOffers, isOfferSaved, toggleSavedOffer, isOfferInWeek, addOfferToWeek, removeOfferFromWeek, weekOffers, isSyncing, isGymStateCurrent, refreshMemberState } = useGymx();
  const [query, setQuery] = useState('');
  const [goal, setGoal] = useState<Goal>('Get stronger');
  const [filter, setFilter] = useState<Filter>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [feedback, setFeedback] = useState('');
  useFocusEffect(useCallback(() => { void refreshMemberState(); }, [refreshMemberState]));
  const normalizedQuery = query.trim().toLowerCase();

  const filteredOffers = useMemo(() => MARKETPLACE_OFFERS.filter((offer) => {
    const searchText = `${offer.title} ${offer.detail} ${offer.hostName} ${offer.role} ${offer.clubName}`.toLowerCase();
    const matchesSearch = !normalizedQuery || searchText.includes(normalizedQuery);
    const matchesGoal = filter === 'Saved offers' || goal === 'Just browse' || offer.goals.includes(goal);
    const matchesFilter = !filter || filter === 'Local clubs' || filter === 'This week' || (filter === 'Under KES 2,000' && Number.parseFloat(offer.price.replace('KES ', '').replace(',', '')) < 2000) || (filter === 'Saved offers' && savedOffers.includes(offer.id));
    return matchesSearch && matchesGoal && matchesFilter;
  }), [filter, goal, normalizedQuery, savedOffers]);

  const filteredClubs = useMemo(() => CLUBS.filter((club) => {
    const searchText = `${club.name} ${club.location} ${club.category} ${club.amenities.join(' ')}`.toLowerCase();
    return !normalizedQuery || searchText.includes(normalizedQuery);
  }), [normalizedQuery]);

  const filteredClasses = useMemo(() => CLASSES.filter((item) => {
    const club = getClub(item.clubId);
    const searchText = `${item.title} ${item.category} ${item.coach} ${club.name}`.toLowerCase();
    return (!normalizedQuery || searchText.includes(normalizedQuery)) && (!filter || filter !== 'Under KES 2,000' || Number.parseFloat(item.price.replace('KES ', '').replace(',', '')) < 2000);
  }), [filter, normalizedQuery]);

  const announce = (message: string) => {
    setFeedback(message);
    setTimeout(() => setFeedback(''), 2200);
  };
  const toggleWeek = (offerId: string, title: string) => {
    if (isOfferInWeek(offerId)) {
      removeOfferFromWeek(offerId);
      announce(`${title} removed from your week`);
    } else {
      addOfferToWeek(offerId);
      announce(`${title} added to your week`);
    }
  };

  return <Page>
    <AppHeader subtitle={member.locationLabel ? `Shortlist near ${member.locationLabel}` : 'A considered local fitness shortlist'} onProfile={() => router.push('/profile')} />
    <View style={[styles.intro, { backgroundColor: colors.foreground }]}>
      <Text style={[styles.kicker, { color: colors.primary }]}>MEMBER MARKETPLACE · {member.locationLabel ? member.locationLabel.toUpperCase() : 'YOUR AREA'}</Text>
      <Text style={[styles.title, { color: colors.background }]}>Find a way{'\n'}<Text style={{ color: colors.plum, fontStyle: 'italic' }}>in.</Text></Text>
      <Text style={[styles.introCopy, { color: colors.foregroundMuted }]}>Not a directory. A considered shortlist for how you want to feel this week.</Text>
      {!member.locationLabel ? <Pressable testID="set-location" onPress={() => router.push('/locations')} style={[styles.locationPrompt, { backgroundColor: colors.primary }]}><Icon name="map-pin" size={14} color={colors.foreground} /><Text style={[styles.locationPromptText, { color: colors.foreground }]}>Find gyms near your area</Text><Icon name="arrow-right" size={14} color={colors.foreground} /></Pressable> : null}
    </View>
    <Pressable testID="refresh-gym-availability" onPress={() => { void refreshMemberState(); }} style={[styles.liveAvailability, { backgroundColor: colors.primarySoft }]}><Icon name="clock" size={14} color={colors.foreground} /><Text style={[styles.liveAvailabilityText, { color: colors.foreground }]}>{isSyncing ? 'Refreshing availability with publishing gyms…' : isGymStateCurrent ? 'Live availability from publishing gyms' : 'Availability may be out of date · refresh now'}</Text></Pressable>
    <View style={styles.searchRow}><View style={{ flex: 1 }}><SearchField value={query} onChangeText={setQuery} placeholder="Search a coach, club or class" /></View><Pressable testID="toggle-marketplace-filters" accessibilityLabel="Toggle filters" onPress={() => setShowFilters((current) => !current)} style={[styles.filterButton, { backgroundColor: showFilters ? colors.foreground : colors.surface, borderColor: colors.border }]}><Icon name="sliders" size={18} color={showFilters ? colors.primary : colors.foreground} /></Pressable></View>
    {showFilters ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}><Pressable onPress={() => setFilter(null)} style={[styles.filter, { backgroundColor: !filter ? colors.foreground : colors.surfaceMuted, borderColor: !filter ? colors.foreground : colors.border }]}><Text style={[styles.filterText, { color: !filter ? colors.background : colors.mutedForeground }]}>All nearby</Text></Pressable>{filters.map((item) => <Pressable key={item} testID={`marketplace-filter-${item.toLowerCase().replaceAll(' ', '-')}`} onPress={() => setFilter(filter === item ? null : item)} style={[styles.filter, { backgroundColor: filter === item ? colors.foreground : colors.surfaceMuted, borderColor: filter === item ? colors.foreground : colors.border }]}><Text style={[styles.filterText, { color: filter === item ? colors.background : colors.mutedForeground }]}>{item}</Text></Pressable>)}</ScrollView> : null}
    <SectionHeading label="Start with a feeling" action={`${weekOffers.length} in your week`} onAction={() => router.push('/bookings')} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.goalRow}>{goals.map((item) => <Pressable key={item} testID={`goal-${item.toLowerCase().replaceAll(' ', '-')}`} onPress={() => setGoal(item)} style={[styles.goal, { backgroundColor: goal === item ? colors.foreground : 'transparent', borderColor: goal === item ? colors.foreground : colors.border }]}><Text style={[styles.goalText, { color: goal === item ? colors.background : colors.mutedForeground }]}>{item}</Text>{goal === item ? <Icon name="arrow-right" size={14} color={colors.primary} /> : null}</Pressable>)}</ScrollView>
    <SectionHeading label="Made for you" action={`${filteredOffers.length} picks`} />
    {filteredOffers.length ? filteredOffers.map((offer) => <MarketplaceOfferCard key={offer.id} offer={offer} spots={availableSpots(offer.classId)} saved={isOfferSaved(offer.id)} inWeek={isOfferInWeek(offer.id)} onToggleSave={() => { toggleSavedOffer(offer.id); announce(isOfferSaved(offer.id) ? 'Offer removed from saved' : 'Offer saved for later'); }} onAddToWeek={() => toggleWeek(offer.id, offer.title)} onPress={() => router.push('/class/' + offer.classId)} />) : <EmptyState icon={filter === 'Saved offers' ? 'heart' : 'search'} title={filter === 'Saved offers' ? 'No saved offers yet' : 'Nothing matched that feeling'} detail={filter === 'Saved offers' ? 'Save an offer from your shortlist and it will be ready here whenever you return.' : 'Try another feeling, remove a filter, or search for a different coach or class.'} />}
    <SectionHeading label="Gyms near you" action={`${filteredClubs.length} found`} />
    {filteredClubs.map((club) => <View key={club.id}><View style={[styles.categoryLine, { backgroundColor: colors.primarySoft }]}><Text style={[styles.categoryText, { color: colors.foreground }]}>{club.category}</Text><Text style={[styles.categoryText, { color: colors.mutedForeground }]}>{club.memberships.length} plans</Text></View><ClubCard club={club} favorite={favorites.includes(club.id)} onFavorite={() => toggleFavorite(club.id)} onPress={() => router.push('/club/' + club.id)} /></View>)}
    <SectionHeading label={normalizedQuery ? 'Matching sessions' : 'More ways in'} action="Full timetable" onAction={() => router.push('/schedule')} />
    {filteredClasses.slice(0, 3).map((item) => <ClassCard key={item.id} item={item} spots={availableSpots(item.id)} booked={isBooked(item.id)} onPress={() => router.push('/class/' + item.id)} />)}
    {!filteredClubs.length && !filteredClasses.length ? <Text style={[uiStyles.noResults, { color: colors.mutedForeground }]}>Nothing matches that search yet.</Text> : null}
    <View style={[styles.marketplaceNote, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><Text style={[styles.noteTitle, { color: colors.foreground }]}>You pay the gym, not GYMX</Text><Text style={[styles.noteCopy, { color: colors.mutedForeground }]}>GYMX helps you discover and manage your fitness life. Each gym sets its own prices, renewals, availability, and cancellation policies.</Text></View>
    {feedback ? <View testID="marketplace-feedback" style={[styles.feedback, { backgroundColor: colors.foreground }]}><Icon name="check" size={15} color={colors.primary} /><Text style={[styles.feedbackText, { color: colors.background }]}>{feedback}</Text></View> : null}
  </Page>;
}

const styles = {
  liveAvailability: { minHeight: 39, borderRadius: 5, paddingHorizontal: 11, marginBottom: 14, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, alignSelf: 'flex-start' as const },
  liveAvailabilityText: { fontSize: 10, fontWeight: '700' as const },
  intro: { borderRadius: 5, padding: 19, minHeight: 226, justifyContent: 'flex-end' as const, marginBottom: 19 },
  kicker: { fontSize: 9, fontWeight: '800' as const, letterSpacing: 1.2, marginBottom: 16 },
  title: { fontSize: 43, lineHeight: 42, fontWeight: '700' as const, letterSpacing: -2 },
  introCopy: { fontSize: 12, lineHeight: 18, marginTop: 13, maxWidth: 290 },
  locationPrompt: { minHeight: 39, borderRadius: 5, paddingHorizontal: 11, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, alignSelf: 'flex-start' as const, marginTop: 15 },
  locationPromptText: { fontSize: 10, fontWeight: '700' as const },
  searchRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  filterButton: { width: 48, height: 48, borderRadius: 5, borderWidth: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  filterRow: { gap: 8, paddingVertical: 2, paddingRight: 20 },
  filter: { height: 35, borderRadius: 5, borderWidth: 1, paddingHorizontal: 11, alignItems: 'center' as const, justifyContent: 'center' as const },
  filterText: { fontSize: 10, fontWeight: '700' as const },
  goalRow: { gap: 7, paddingBottom: 2, paddingRight: 20 },
  goal: { minHeight: 40, borderRadius: 5, borderWidth: 1, paddingHorizontal: 13, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7 },
  goalText: { fontSize: 10, fontWeight: '700' as const },
  categoryLine: { minHeight: 28, borderRadius: 5, paddingHorizontal: 10, marginBottom: -6, zIndex: 1, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  categoryText: { fontSize: 10, fontWeight: '700' as const },
  marketplaceNote: { borderWidth: 1, borderRadius: 5, padding: 15, marginTop: 18 },
  noteTitle: { fontSize: 13, fontWeight: '700' as const },
  noteCopy: { fontSize: 11, lineHeight: 16, marginTop: 5 },
  feedback: { position: 'absolute' as const, bottom: 28, alignSelf: 'center' as const, borderRadius: 5, paddingHorizontal: 15, paddingVertical: 11, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7 },
  feedbackText: { fontSize: 10, fontWeight: '600' as const },
};