import React, { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppHeader, ClassCard, EmptyState, Icon, Page, SectionHeading, uiStyles } from '@/components/GymxUI';
import { CLASSES, MARKETPLACE_OFFERS, getClass, getClub } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function BookingsScreen() {
  const router = useRouter();
  const colors = useColors();
  const { bookings, cancelBooking, isBooked, availableSpots, weekOffers, removeOfferFromWeek, isSyncing, isGymStateCurrent, refreshMemberState } = useGymx();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [pendingCancellation, setPendingCancellation] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  useFocusEffect(useCallback(() => { void refreshMemberState(); }, [refreshMemberState]));
  const current = tab === 'upcoming' ? bookings : [];
  const plannedOffers = MARKETPLACE_OFFERS.filter((offer) => weekOffers.includes(offer.id) && !bookings.some((booking) => booking.classId === offer.classId));
  const confirmCancellation = async (bookingId: string) => {
    const result = await cancelBooking(bookingId);
    setPendingCancellation(null);
    setFeedback(result.status === 'confirmed' ? 'Reservation cancelled with the gym. Your week is still here when you are ready.' : result.message);
  };

  return <Page>
    <AppHeader subtitle="Your movement, your rhythm" onProfile={() => router.push('/profile')} />
    <Text style={[uiStyles.screenTitle, { color: colors.foreground }]}>Your week</Text>
    <Text style={[uiStyles.screenDetail, { color: colors.mutedForeground }]}>Keep ideas here first, then reserve when the time feels right.</Text>
    <Pressable testID="refresh-gym-bookings" onPress={() => { void refreshMemberState(); }} style={styles.syncLine}><Icon name="clock" size={13} color={colors.primaryText} /><Text style={[styles.syncText, { color: colors.primaryText }]}>{isSyncing ? 'Refreshing directly with your gyms…' : isGymStateCurrent ? 'Bookings and availability are current with your gyms' : 'Gym availability may be out of date · refresh now'}</Text></Pressable>
    <View style={[uiStyles.segmented, { backgroundColor: colors.surfaceMuted }]}><Pressable testID="bookings-upcoming-tab" onPress={() => setTab('upcoming')} style={[uiStyles.segment, tab === 'upcoming' && { backgroundColor: colors.surface }]}><Text style={[uiStyles.segmentText, { color: tab === 'upcoming' ? colors.foreground : colors.mutedForeground }]}>Upcoming</Text></Pressable><Pressable testID="bookings-past-tab" onPress={() => setTab('past')} style={[uiStyles.segment, tab === 'past' && { backgroundColor: colors.surface }]}><Text style={[uiStyles.segmentText, { color: tab === 'past' ? colors.foreground : colors.mutedForeground }]}>Past visits</Text></Pressable></View>
    {tab === 'upcoming' && plannedOffers.length ? <><SectionHeading label="Saved for your week" action={`${plannedOffers.length} planned`} />{plannedOffers.map((offer) => <View key={offer.id} style={[styles.planCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.planMark, { backgroundColor: offer.color === 'plum' ? colors.plum : offer.color === 'ochre' ? colors.ochre : colors.sage }]} /><View style={styles.planCopy}><Text style={[styles.planTitle, { color: colors.foreground }]}>{offer.title}</Text><Text style={[styles.planMeta, { color: colors.mutedForeground }]}>{offer.clubName} · {offer.time} · {offer.price}</Text></View><Pressable testID={`remove-week-${offer.id}`} onPress={() => removeOfferFromWeek(offer.id)} hitSlop={8} style={styles.removeButton}><Icon name="x" size={16} color={colors.mutedForeground} /></Pressable><Pressable testID={`view-week-${offer.id}`} onPress={() => router.push('/class/' + offer.classId)} style={[styles.viewPlan, { backgroundColor: colors.primary }]}><Icon name="arrow-right" size={14} color={colors.foreground} /></Pressable></View>)}</> : null}
    <SectionHeading label={tab === 'upcoming' ? 'Next up' : 'Completed'} action={tab === 'upcoming' ? `${current.length} booked` : undefined} />
    {tab === 'upcoming' && current.length ? current.map((booking) => {
      const item = getClass(booking.classId);
      return <React.Fragment key={booking.id}><ClassCard item={item} booked onPress={() => router.push('/class/' + item.id)} />{pendingCancellation === booking.id ? <View testID="cancel-booking-confirmation" style={[styles.cancelConfirm, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><View style={{ flex: 1 }}><Text style={[styles.cancelConfirmTitle, { color: colors.foreground }]}>Cancel this reservation?</Text><Text style={[styles.cancelConfirmCopy, { color: colors.mutedForeground }]}>The gym will release your spot. No new charge is made.</Text></View><View style={styles.cancelConfirmActions}><Pressable testID="keep-booking" onPress={() => setPendingCancellation(null)} style={styles.cancelTextButton}><Text style={[styles.cancelTextButtonLabel, { color: colors.mutedForeground }]}>Keep</Text></Pressable><Pressable testID="confirm-cancel-booking" onPress={() => { void confirmCancellation(booking.id); }} style={[styles.confirmCancelButton, { backgroundColor: colors.foreground }]}><Text style={[styles.confirmCancelText, { color: colors.background }]}>Cancel</Text></Pressable></View></View> : <Pressable testID="cancel-booking" onPress={() => setPendingCancellation(booking.id)}><Text style={[uiStyles.cancelLink, { color: colors.mutedForeground }]}>Cancel reservation</Text></Pressable>}</React.Fragment>;
    }) : tab === 'past' ? <EmptyState icon="check" title="Your history starts here" detail="Completed sessions will appear here after you train." /> : plannedOffers.length ? <View style={[styles.bookingPrompt, { backgroundColor: colors.primarySoft }]}><Icon name="calendar" size={17} color={colors.foreground} /><Text style={[styles.bookingPromptText, { color: colors.foreground }]}>Your week is taking shape. Open a planned session to reserve a spot with the gym.</Text></View> : <EmptyState icon="calendar" title="Nothing booked yet" detail="Find a class that fits your week, add it to your plan, then reserve your spot." />}
    <SectionHeading label="Recommended this week" />
    {CLASSES.filter((item) => !isBooked(item.id)).slice(0, 2).map((item) => <ClassCard key={item.id} item={item} spots={availableSpots(item.id)} onPress={() => router.push('/class/' + item.id)} />)}
    {bookings.length ? <View style={[styles.ownerNote, { backgroundColor: colors.surfaceMuted }]}><Text style={[styles.ownerTitle, { color: colors.foreground }]}>Your reservation is with {getClub(getClass(bookings[0].classId).clubId).name}</Text><Text style={[styles.ownerCopy, { color: colors.mutedForeground }]}>For changes, cancellations, or refunds, contact the gym that published the class.</Text></View> : null}
    {feedback ? <View testID="booking-feedback" style={[styles.feedback, { backgroundColor: colors.foreground }]}><Icon name="check" size={15} color={colors.primary} /><Text style={[styles.feedbackText, { color: colors.background }]}>{feedback}</Text></View> : null}
  </Page>;
}

const styles = {
  syncLine: { minHeight: 36, borderRadius: 12, paddingHorizontal: 10, marginTop: 10, marginBottom: 5, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, alignSelf: 'flex-start' as const },
  syncText: { fontSize: 10, fontWeight: '700' as const },
  planCard: { minHeight: 78, borderRadius: 17, borderWidth: 1, padding: 11, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, marginBottom: 9 },
  planMark: { width: 5, height: 48, borderRadius: 4 },
  planCopy: { flex: 1 },
  planTitle: { fontSize: 12, fontWeight: '700' as const, lineHeight: 16 },
  planMeta: { fontSize: 10, marginTop: 5 },
  removeButton: { padding: 6 },
  viewPlan: { width: 34, height: 34, borderRadius: 17, alignItems: 'center' as const, justifyContent: 'center' as const },
  cancelConfirm: { borderRadius: 15, borderWidth: 1, padding: 12, marginTop: -3, marginBottom: 12 },
  cancelConfirmTitle: { fontSize: 12, fontWeight: '700' as const },
  cancelConfirmCopy: { fontSize: 10, lineHeight: 14, marginTop: 4 },
  cancelConfirmActions: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'flex-end' as const, gap: 8, marginTop: 10 },
  cancelTextButton: { minHeight: 34, paddingHorizontal: 8, justifyContent: 'center' as const },
  cancelTextButtonLabel: { fontSize: 10, fontWeight: '700' as const },
  confirmCancelButton: { minHeight: 34, borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center' as const },
  confirmCancelText: { fontSize: 10, fontWeight: '700' as const },
  bookingPrompt: { borderRadius: 16, padding: 13, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, marginBottom: 4 },
  bookingPromptText: { flex: 1, fontSize: 11, lineHeight: 16, fontWeight: '600' as const },
  ownerNote: { borderRadius: 16, padding: 14, marginTop: 8 },
  ownerTitle: { fontSize: 12, fontWeight: '700' as const },
  ownerCopy: { fontSize: 10, lineHeight: 15, marginTop: 4 },
  feedback: { borderRadius: 17, paddingHorizontal: 13, paddingVertical: 10, marginTop: 18, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 7, alignSelf: 'flex-start' as const },
  feedbackText: { fontSize: 10, fontWeight: '600' as const },
};