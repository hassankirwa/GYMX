import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BackHeader, Icon, Page, PrimaryButton, uiStyles } from '@/components/GymxUI';
import { getClass, getClassAccess, getClub, imageForKey, TRAINERS } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function ClassDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const { isBooked, availableSpots, onboardingComplete, setPendingCheckout, accessMembershipForClub, bookClass } = useGymx();
  const item = getClass(id ?? 'strength-1');
  const club = getClub(item.clubId);
  const trainer = TRAINERS.find((candidate) => candidate.name === item.coach);
  const booked = isBooked(item.id);
  const spots = availableSpots(item.id);
  const [includedBookingComplete, setIncludedBookingComplete] = useState(false);
  const [bookingMessage, setBookingMessage] = useState('');
  const membership = accessMembershipForClub(item.clubId);
  const access = getClassAccess(item, membership?.tier ?? 'guest');
  const reserve = async () => {
    if (booked) {
      router.push('/bookings');
      return;
    }
    if (!onboardingComplete) {
      setPendingCheckout({ kind: 'class', classId: item.id });
      router.push('/join');
      return;
    }
    if (access.isIncluded) {
      const result = await bookClass(item.id);
      if (result.status === 'confirmed') setIncludedBookingComplete(true);
      else setBookingMessage(result.message);
      return;
    }
    router.push({ pathname: '/checkout', params: { kind: 'class', classId: item.id } });
  };

  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Class details" onBack={() => router.back()} /><Page contentStyle={{ paddingTop: 0 }}><Image source={imageForKey(item.imageKey)} style={uiStyles.classDetailImage} /><View style={[uiStyles.levelPill, { backgroundColor: colors.primarySoft }]}><Text style={[uiStyles.levelText, { color: colors.foreground }]}>{item.level}</Text></View><Text style={[uiStyles.detailTitle, { color: colors.foreground }]}>{item.title}</Text><Pressable onPress={() => router.push('/club/' + club.id)} style={styles.clubLink}><Icon name="map-pin" size={15} color={colors.primaryText} /><Text style={[styles.clubLinkText, { color: colors.primaryText }]}>{club.name} · {club.distance}</Text></Pressable><Text style={[uiStyles.classDate, { color: colors.primary }]}>{item.date + ' · ' + item.time}</Text><Text style={[uiStyles.bodyCopy, { color: colors.mutedForeground }]}>This gym has published a coached {item.category.toLowerCase()} session designed to help you train with more structure and confidence.</Text><View style={[styles.accessCard, { backgroundColor: access.label === 'Included' ? colors.primarySoft : colors.surfaceMuted, borderColor: colors.border }]}><View style={[styles.accessIcon, { backgroundColor: access.label === 'Drop-In' ? colors.gold : access.label === 'Add-On' ? colors.blue : colors.primary }]}><Icon name={access.isIncluded ? 'check' : 'credit-card'} size={17} color={colors.foreground} /></View><View style={{ flex: 1 }}><Text style={[styles.accessLabel, { color: colors.foreground }]}>{access.label} access · {access.price}</Text><Text style={[styles.accessDetail, { color: colors.mutedForeground }]}>{access.detail}{membership ? ` at ${club.name}` : ' at this gym'}</Text></View></View><Text style={[uiStyles.thingsLabel, { color: colors.foreground }]}>Your reservation includes</Text><Text style={[uiStyles.bodyCopy, { color: colors.mutedForeground }]}>One session at {club.name}, guided by the listed trainer. Bring a towel and water bottle.</Text><View style={uiStyles.infoGrid}><View style={[uiStyles.infoBox, { backgroundColor: colors.surface, borderColor: colors.border }]}><Icon name="map-pin" size={20} color={colors.primary} /><Text style={[uiStyles.infoCaption, { color: colors.mutedForeground }]}>AREA</Text><Text style={[uiStyles.infoValue, { color: colors.foreground }]}>{item.room}</Text></View><View style={[uiStyles.infoBox, { backgroundColor: colors.surface, borderColor: colors.border }]}><Icon name="clock" size={20} color={colors.primary} /><Text style={[uiStyles.infoCaption, { color: colors.mutedForeground }]}>DURATION</Text><Text style={[uiStyles.infoValue, { color: colors.foreground }]}>{item.duration}</Text></View></View><Pressable testID="view-trainer-details" onPress={() => trainer ? router.push('/trainer/' + trainer.id) : undefined} style={[uiStyles.coachBox, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[uiStyles.coachAvatar, { backgroundColor: colors.primarySoft }]}><Icon name="user" size={18} color={colors.foreground} /></View><View style={{ flex: 1 }}><Text style={[uiStyles.infoCaption, { color: colors.mutedForeground }]}>YOUR TRAINER</Text><Text style={[uiStyles.infoValue, { color: colors.foreground }]}>{item.coach}</Text></View><Icon name="chevron-right" size={17} color={colors.mutedForeground} /></Pressable><View style={[styles.policy, { backgroundColor: colors.surfaceMuted }]}><Text style={[styles.policyTitle, { color: colors.foreground }]}>Gym booking policy</Text><Text style={[styles.policyText, { color: colors.mutedForeground }]}>Cancel up to 4 hours before the start time to return the reservation. {spots ? `This class currently has ${spots} spaces left.` : 'This class is currently full.'}</Text></View>{bookingMessage ? <View testID="gym-booking-unavailable" style={[styles.unavailable, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><Icon name="calendar" size={17} color={colors.foreground} /><Text style={[styles.unavailableText, { color: colors.foreground }]}>{bookingMessage}</Text></View> : null}{includedBookingComplete ? <View testID="included-booking-confirmation" style={[styles.confirmation, { backgroundColor: colors.primarySoft }]}><Icon name="check-circle" size={18} color={colors.foreground} /><View style={{ flex: 1 }}><Text style={[styles.confirmationTitle, { color: colors.foreground }]}>Included class booked</Text><Text style={[styles.confirmationCopy, { color: colors.foreground }]}>Your spot at {club.name} is confirmed.</Text></View><Pressable testID="view-included-booking" onPress={() => router.push('/bookings')}><Text style={[styles.confirmationAction, { color: colors.primaryText }]}>View</Text></Pressable></View> : null}<View style={uiStyles.bookingFooter}><View><Text style={[uiStyles.infoCaption, { color: colors.mutedForeground }]}>{item.date + ' · ' + item.time}</Text><Text style={[uiStyles.priceLarge, { color: colors.foreground }]}>{access.price} <Text style={[uiStyles.priceSmall, { color: colors.mutedForeground }]}>{access.label === 'Included' ? 'included with your plan' : `with ${club.name}`}</Text></Text></View><PrimaryButton testID="reserve-class" label={booked ? 'View booking' : spots ? access.isIncluded ? 'Book included class' : `Reserve for ${access.price}` : 'View availability'} icon={booked ? 'check' : 'arrow-right'} onPress={() => { void reserve(); }} /></View></Page></View>;
}

const styles = {
  clubLink: { alignSelf: 'flex-start' as const, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5, marginTop: 8 },
  clubLinkText: { fontSize: 12, fontWeight: '700' as const },
  policy: { borderRadius: 15, padding: 13, marginTop: 14 },
  policyTitle: { fontSize: 12, fontWeight: '700' as const },
  policyText: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  accessCard: { minHeight: 72, borderRadius: 16, borderWidth: 1, padding: 12, marginTop: 18, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  accessIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const },
  accessLabel: { fontSize: 13, fontWeight: '700' as const },
  accessDetail: { fontSize: 10, marginTop: 4 },
  confirmation: { minHeight: 68, borderRadius: 15, padding: 12, marginTop: 13, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9 },
  confirmationTitle: { fontSize: 12, fontWeight: '700' as const },
  confirmationCopy: { fontSize: 10, marginTop: 3 },
  confirmationAction: { fontSize: 11, fontWeight: '800' as const, padding: 5 },
  unavailable: { minHeight: 55, borderRadius: 15, borderWidth: 1, padding: 12, marginTop: 13, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9 },
  unavailableText: { flex: 1, fontSize: 10, lineHeight: 14, fontWeight: '600' as const },
};