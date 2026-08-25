import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BackHeader, ClassCard, Icon, Page, SearchField, SectionHeading, uiStyles } from '@/components/GymxUI';
import { getClassAccess } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

const days = ['Thu 26', 'Fri 27', 'Sat 28'];

export default function ScheduleScreen() {
  const router = useRouter();
  const colors = useColors();
  const params = useLocalSearchParams<{ clubId?: string }>();
  const { classes: catalogClasses, clubs, isBooked, availableSpots, selectedClubId, accessMembershipForClub } = useGymx();
  const [selectedDay, setSelectedDay] = useState('Thu 26');
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'selected' | 'all'>('selected');
  const scopedClubId = params.clubId ?? selectedClubId;
  const selectedClub = scopedClubId ? clubs.find((club) => club.id === scopedClubId) ?? null : null;
  const sessions = useMemo(() => catalogClasses.filter((item) => {
    const matchesSearch = `${item.title} ${item.category} ${item.coach}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesDay = item.dateShort === selectedDay;
    const matchesScope = scope === 'all' || !scopedClubId || item.clubId === scopedClubId;
    return matchesSearch && matchesDay && matchesScope;
  }), [catalogClasses, query, scope, scopedClubId, selectedDay]);

  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}>
    <BackHeader title="Timetable" onBack={() => router.back()} />
    <Page contentStyle={{ paddingTop: 2 }}>
      <Text style={[uiStyles.screenDetail, { color: colors.mutedForeground }]}>{selectedClub ? `${selectedClub.name} first, with access prices calculated for you.` : 'Choose a gym membership or book a drop-in session.'}</Text>
      <View style={{ marginTop: 17 }}><SearchField value={query} onChangeText={setQuery} placeholder="Search classes or coaches" /></View>
      <View style={[styles.scope, { backgroundColor: colors.surfaceMuted }]}><Pressable testID="schedule-selected-gym" onPress={() => setScope('selected')} style={[styles.scopeItem, scope === 'selected' && { backgroundColor: colors.surface }]}><Text style={[styles.scopeText, { color: scope === 'selected' ? colors.foreground : colors.mutedForeground }]}>{selectedClub ? 'My gym' : 'Closest gyms'}</Text></Pressable><Pressable testID="schedule-all-gyms" onPress={() => setScope('all')} style={[styles.scopeItem, scope === 'all' && { backgroundColor: colors.surface }]}><Text style={[styles.scopeText, { color: scope === 'all' ? colors.foreground : colors.mutedForeground }]}>All gyms</Text></Pressable></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={uiStyles.dayScroller}>{days.map((day) => <Pressable key={day} testID={`schedule-day-${day.replaceAll(' ', '-')}`} onPress={() => setSelectedDay(day)} style={[uiStyles.dayPill, { backgroundColor: selectedDay === day ? colors.foreground : colors.surfaceMuted, borderColor: selectedDay === day ? colors.foreground : colors.border }]}><Text style={[uiStyles.dayText, { color: selectedDay === day ? colors.background : colors.mutedForeground }]}>{day}</Text></Pressable>)}</ScrollView>
      <View style={[styles.legend, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.primarySoft }]} /><Text style={[styles.legendText, { color: colors.foreground }]}>Included</Text></View><View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.blue }]} /><Text style={[styles.legendText, { color: colors.foreground }]}>Add-On</Text></View><View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.gold }]} /><Text style={[styles.legendText, { color: colors.foreground }]}>Drop-In</Text></View></View>
      <SectionHeading label={`${selectedDay} classes`} action={scope === 'all' ? 'All locations' : selectedClub?.name} />
      {sessions.length ? sessions.map((item) => {
        const membership = accessMembershipForClub(item.clubId);
        const tier = membership?.tier ?? 'guest';
        return <ClassCard key={item.id} item={item} spots={availableSpots(item.id)} booked={isBooked(item.id)} access={getClassAccess(item, tier)} onPress={() => router.push('/class/' + item.id)} />;
      }) : <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}><Icon name="calendar" size={21} color={colors.mutedForeground} /><Text style={[styles.emptyTitle, { color: colors.foreground }]}>No sessions match this view</Text><Text style={[styles.emptyCopy, { color: colors.mutedForeground }]}>Try another day, switch to all gyms, or search for a different class.</Text></View>}
      <Pressable testID="schedule-change-location" onPress={() => router.push('/locations')} style={[styles.locationLink, { backgroundColor: colors.primarySoft }]}><Icon name="map-pin" size={16} color={colors.foreground} /><Text style={[styles.locationLinkText, { color: colors.foreground }]}>View or change your gym location</Text><Icon name="chevron-right" size={16} color={colors.foreground} /></Pressable>
    </Page>
  </View>;
}

const styles = {
  scope: { height: 46, borderRadius: 5, padding: 4, flexDirection: 'row' as const, marginBottom: 17 },
  scopeItem: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 5 },
  scopeText: { fontSize: 11, fontWeight: '700' as const },
  legend: { minHeight: 43, borderRadius: 5, borderWidth: 1, paddingHorizontal: 10, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, marginTop: 16 },
  legendItem: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 9, fontWeight: '700' as const },
  empty: { borderRadius: 5, borderWidth: 1, padding: 25, alignItems: 'center' as const },
  emptyTitle: { fontSize: 15, fontWeight: '700' as const, marginTop: 11 },
  emptyCopy: { fontSize: 11, lineHeight: 16, textAlign: 'center' as const, marginTop: 5 },
  locationLink: { minHeight: 52, borderRadius: 5, paddingHorizontal: 13, marginTop: 18, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  locationLinkText: { flex: 1, fontSize: 11, fontWeight: '700' as const },
};