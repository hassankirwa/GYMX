import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BackHeader, Icon, Page, SearchField, uiStyles } from '@/components/GymxUI';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function LocationsScreen() {
  const router = useRouter();
  const colors = useColors();
  const { clubs: catalogClubs, catalogError, favorites, toggleFavorite, onboardingComplete, selectedClubId, setSelectedClub, setMemberLocation, membershipForClub, accessMembershipForClub } = useGymx();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'list' | 'map'>('list');
  const normalizedQuery = query.trim().toLowerCase();
  const clubs = useMemo(() => catalogClubs.filter((club) => !normalizedQuery || `${club.name} ${club.location} ${club.category}`.toLowerCase().includes(normalizedQuery)), [catalogClubs, normalizedQuery]);
  const chooseLocation = (clubId: string) => {
    setSelectedClub(clubId);
    const club = catalogClubs.find((item) => item.id === clubId);
    if (club) setMemberLocation(club.location.split(',')[1]?.trim() ?? club.location, 'manual');
    router.replace('/(tabs)');
  };

  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}>
    <BackHeader title="Find a location" onBack={() => router.back()} />
    <Page contentStyle={{ paddingTop: 1 }}>
      <View style={[styles.intro, { backgroundColor: colors.foreground }]}>
        <Text style={[styles.overline, { color: colors.primary }]}>YOUR NEAREST GYMX CLUB</Text>
        <Text style={[styles.title, { color: colors.background }]}>Start where{'\n'}you are.</Text>
        <Text style={[styles.copy, { color: colors.foregroundMuted }]}>Compare nearby floors, plans, and class schedules before you commit.</Text>
      </View>
      <View style={styles.searchRow}><View style={{ flex: 1 }}><SearchField value={query} onChangeText={setQuery} placeholder="Search city or area" /></View><Pressable testID="location-map-view" accessibilityLabel="Toggle map view" onPress={() => setView(view === 'list' ? 'map' : 'list')} style={[styles.mapButton, { backgroundColor: view === 'map' ? colors.foreground : colors.surface, borderColor: colors.border }]}><Icon name="map-pin" size={18} color={view === 'map' ? colors.primary : colors.foreground} /></Pressable></View>
      <View style={[styles.viewNotice, { backgroundColor: colors.primarySoft }]}><Icon name="map-pin" size={15} color={colors.foreground} /><Text style={[styles.viewNoticeText, { color: colors.foreground }]}>{view === 'map' ? 'Map preview · select a pin below to continue' : 'Showing the closest clubs first'}</Text></View>
      {view === 'map' ? <View testID="location-map-preview" style={[styles.mapPreview, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><View style={[styles.mapGrid, { borderColor: colors.border }]} /><View style={styles.mapPins}>{clubs.map((club, index) => <Pressable key={club.id} testID={`map-pin-${club.id}`} onPress={() => chooseLocation(club.id)} style={[styles.mapPin, { backgroundColor: index === 0 ? colors.primary : colors.foreground, left: index === 0 ? '28%' : '66%', top: index === 0 ? '31%' : '57%' }]}><Icon name="map-pin" size={18} color={index === 0 ? colors.foreground : colors.primary} /></Pressable>)}</View><Text style={[styles.mapLabel, { color: colors.mutedForeground }]}>Demo map view · live GPS is not required</Text></View> : null}
      {catalogError ? <Text style={[styles.headingMeta, { color: colors.mutedForeground, marginBottom: 10 }]}>{catalogError}</Text> : null}
      <View style={styles.headingRow}><Text style={[styles.heading, { color: colors.foreground }]}>Nearby gyms ({clubs.length})</Text><Text style={[styles.headingMeta, { color: colors.mutedForeground }]}>{onboardingComplete ? 'Choose your home club' : 'No account needed'}</Text></View>
      {clubs.length ? clubs.map((club) => {
        const activeMembership = membershipForClub(club.id);
        const accessMembership = accessMembershipForClub(club.id);
        return <View key={club.id} testID={`location-card-${club.id}`} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardTop}><View style={{ flex: 1 }}><Text style={[styles.clubName, { color: colors.foreground }]}>{club.name}</Text><Text style={[styles.location, { color: colors.mutedForeground }]}><Text>{club.location}</Text> · {club.distance}</Text></View><Pressable testID={`favorite-location-${club.id}`} onPress={() => toggleFavorite(club.id)} hitSlop={9}><Icon name="heart" size={19} color={favorites.includes(club.id) ? colors.primaryText : colors.mutedForeground} /></Pressable></View>
          <View style={styles.statusRow}><View style={[styles.statusDot, { backgroundColor: club.status === 'Open' ? colors.primaryText : colors.ochre }]} /><Text style={[styles.status, { color: colors.foreground }]}>{club.status} floor</Text><Text style={[styles.statusDetail, { color: colors.mutedForeground }]}>{club.statusDetail}</Text></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.planRow}>{club.memberships.map((plan) => <View key={plan.id} style={[styles.planPill, { backgroundColor: colors.surfaceMuted }]}><Text style={[styles.planTier, { color: colors.primaryText }]}>{plan.tier.toUpperCase()}</Text><Text style={[styles.planText, { color: colors.foreground }]}>{plan.name} · {plan.price}</Text></View>)}</ScrollView>
          <View style={styles.actionRow}><Pressable testID={`location-schedule-${club.id}`} onPress={() => router.push({ pathname: '/schedule', params: { clubId: club.id } })} style={[styles.secondaryAction, { borderColor: colors.border }]}><Icon name="calendar" size={14} color={colors.foreground} /><Text style={[styles.actionText, { color: colors.foreground }]}>View schedule</Text></Pressable><Pressable testID={`location-apply-${club.id}`} onPress={() => router.push('/club/' + club.id)} style={[styles.primaryAction, { backgroundColor: colors.foreground }]}><Text style={[styles.actionText, { color: colors.background }]}>{accessMembership ? 'Open my gym' : 'Apply for membership'}</Text><Icon name="arrow-right" size={14} color={colors.background} /></Pressable></View>
          {onboardingComplete && (activeMembership || accessMembership) ? <Pressable testID={`select-location-${club.id}`} onPress={() => chooseLocation(club.id)} style={styles.selectAction}><Text style={[styles.selectText, { color: colors.primaryText }]}>{selectedClubId === club.id ? 'Selected for your daily hub' : 'Use as my daily hub gym'}</Text></Pressable> : null}
        </View>;
      }) : <View style={[styles.noResults, { backgroundColor: colors.surface, borderColor: colors.border }]}><Icon name="search" size={21} color={colors.mutedForeground} /><Text style={[styles.noResultsTitle, { color: colors.foreground }]}>No gyms in this area yet</Text><Text style={[styles.noResultsCopy, { color: colors.mutedForeground }]}>Try Nairobi, Westlands, or Kilimani.</Text></View>}
    </Page>
  </View>;
}

const styles = {
  intro: { borderRadius: 5, padding: 19, minHeight: 186, justifyContent: 'flex-end' as const, marginBottom: 18 },
  overline: { fontSize: 9, fontWeight: '800' as const, letterSpacing: 1.2, marginBottom: 17 },
  title: { fontSize: 36, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -1.4 },
  copy: { fontSize: 12, lineHeight: 18, marginTop: 11, maxWidth: 290 },
  searchRow: { flexDirection: 'row' as const, gap: 8 },
  mapButton: { width: 48, height: 48, borderRadius: 5, borderWidth: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  viewNotice: { minHeight: 38, borderRadius: 5, paddingHorizontal: 11, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, marginTop: -7, marginBottom: 18 },
  viewNoticeText: { fontSize: 10, fontWeight: '700' as const },
  headingRow: { flexDirection: 'row' as const, alignItems: 'baseline' as const, justifyContent: 'space-between' as const, marginBottom: 12 },
  heading: { fontSize: 14, fontWeight: '700' as const, textTransform: 'uppercase' as const, letterSpacing: 1.1 },
  headingMeta: { fontSize: 10 },
  card: { borderRadius: 5, borderWidth: 1, padding: 14, marginBottom: 11 },
  cardTop: { flexDirection: 'row' as const, gap: 10 },
  clubName: { fontSize: 16, fontWeight: '700' as const },
  location: { fontSize: 11, marginTop: 5 },
  statusRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, marginTop: 14 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  status: { fontSize: 11, fontWeight: '700' as const },
  statusDetail: { fontSize: 10, marginLeft: 2 },
  planRow: { gap: 7, paddingVertical: 13 },
  planPill: { borderRadius: 5, paddingHorizontal: 9, paddingVertical: 8 },
  planTier: { fontSize: 8, fontWeight: '800' as const, letterSpacing: 0.8 },
  planText: { fontSize: 10, fontWeight: '600' as const, marginTop: 3 },
  actionRow: { flexDirection: 'row' as const, gap: 8 },
  secondaryAction: { minHeight: 42, borderRadius: 5, borderWidth: 1, paddingHorizontal: 11, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 6 },
  primaryAction: { flex: 1, minHeight: 42, borderRadius: 5, paddingHorizontal: 10, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 6 },
  actionText: { fontSize: 10, fontWeight: '700' as const },
  selectAction: { alignItems: 'center' as const, paddingTop: 12, paddingBottom: 1 },
  selectText: { fontSize: 11, fontWeight: '700' as const },
  mapPreview: { height: 220, borderRadius: 5, borderWidth: 1, marginBottom: 18, overflow: 'hidden' as const },
  mapGrid: { position: 'absolute' as const, left: 22, right: 22, top: 34, bottom: 34, borderWidth: 1, borderStyle: 'dashed' as const, transform: [{ rotate: '-7deg' }] },
  mapPins: { flex: 1 },
  mapPin: { position: 'absolute' as const, width: 40, height: 40, borderRadius: 5, alignItems: 'center' as const, justifyContent: 'center' as const },
  mapLabel: { position: 'absolute' as const, bottom: 12, alignSelf: 'center' as const, fontSize: 10 },
  noResults: { borderRadius: 5, borderWidth: 1, padding: 28, alignItems: 'center' as const },
  noResultsTitle: { fontSize: 15, fontWeight: '700' as const, marginTop: 12 },
  noResultsCopy: { fontSize: 12, marginTop: 5 },
};