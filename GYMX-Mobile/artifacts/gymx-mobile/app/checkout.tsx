import React, { useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BackHeader, EmptyState, Icon, Page, PrimaryButton, SectionHeading, uiStyles } from '@/components/GymxUI';
import { getClass, getClassAccess, getClub } from '@/data/gymx';
import { findAccessMembershipForClub, useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function CheckoutScreen() {
  const params = useLocalSearchParams<{ kind: 'membership' | 'class'; clubId?: string; planId?: string; classId?: string }>();
  const router = useRouter();
  const colors = useColors();
  const { hasMembership, isBooked, availableSpots, addMembership, bookClass, onboardingComplete, setPendingCheckout, accessMembershipForClub, refreshMemberState } = useGymx();
  const [status, setStatus] = useState<'review' | 'completed' | 'failed' | 'unavailable' | 'offline'>('review');
  const [isProcessing, setIsProcessing] = useState(false);
  const [priceUpdateNotice, setPriceUpdateNotice] = useState('');
  const completionLocked = useRef(false);
  const classItem = params.kind === 'class' ? getClass(params.classId ?? 'strength-1') : null;
  const club = getClub(params.clubId ?? classItem?.clubId ?? 'westlands');
  const plan = useMemo(() => club.memberships.find((candidate) => candidate.id === params.planId) ?? club.memberships[0], [club.memberships, params.planId]);
  const classMembership = classItem ? accessMembershipForClub(classItem.clubId) : undefined;
  const classAccess = classItem ? getClassAccess(classItem, classMembership?.tier ?? 'guest') : null;
  const alreadyOwned = params.kind === 'membership' ? hasMembership(club.id) : !!classItem && isBooked(classItem.id);
  const unavailable = params.kind === 'class' && !!classItem && availableSpots(classItem.id) < 1;
  const title = params.kind === 'membership' ? `${plan.name} membership` : classItem?.title ?? 'Class reservation';
  const amount = params.kind === 'membership' ? plan.price : classAccess?.price ?? '€0';
  const checkoutIntent = params.kind === 'membership' ? { kind: 'membership' as const, clubId: club.id, planId: plan.id } : { kind: 'class' as const, classId: classItem?.id };

  const confirm = async () => {
    if (completionLocked.current) return;
    completionLocked.current = true;
    setIsProcessing(true);
    const syncedMemberships = await refreshMemberState();
    if (!syncedMemberships) {
      completionLocked.current = false;
      setIsProcessing(false);
      setStatus('offline');
      return;
    }
    const confirmedClassAccess = classItem ? getClassAccess(classItem, findAccessMembershipForClub(syncedMemberships, classItem.clubId)?.tier ?? 'guest') : null;
    if (params.kind === 'class' && classAccess && confirmedClassAccess && (classAccess.label !== confirmedClassAccess.label || classAccess.price !== confirmedClassAccess.price)) {
      completionLocked.current = false;
      setIsProcessing(false);
      setPriceUpdateNotice(`Your membership was updated by ${club.name}, so we refreshed this reservation to ${confirmedClassAccess.label} · ${confirmedClassAccess.price}. Please review the new price before confirming.`);
      return;
    }
    const confirmedAmount = params.kind === 'membership' ? plan.price : confirmedClassAccess?.price ?? amount;
    const result = params.kind === 'membership'
      ? await addMembership(club.id, plan.id, plan.tier, confirmedAmount, club.name, plan.name)
      : classItem
        ? await bookClass(classItem.id, confirmedClassAccess?.isIncluded ? undefined : { title: `${classItem.title} reservation · ${confirmedClassAccess?.label ?? 'Drop-In'}`, clubName: club.name, amount: confirmedAmount })
        : { status: 'unavailable' as const, message: 'This class is no longer available.' };
    if (result.status !== 'confirmed') {
      completionLocked.current = false;
      setIsProcessing(false);
      setStatus(result.status === 'offline' ? 'offline' : 'unavailable');
      return;
    }
    setPendingCheckout(null);
    setIsProcessing(false);
    setStatus('completed');
  };

  if (!onboardingComplete) return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Create an account" onBack={() => router.back()} /><Page><EmptyState icon="user" title="Create an account to continue" detail="You can explore gym offerings freely. Create a member account before buying a gym membership or reserving a class." /><View style={{ marginTop: 18 }}><PrimaryButton label="Create your member account" icon="arrow-right" onPress={() => { setPendingCheckout(checkoutIntent); router.push('/join'); }} /></View></Page></View>;
  if (status === 'completed') return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Confirmation" onBack={() => router.replace('/(tabs)')} /><Page><EmptyState icon="check-circle" title="You’re all set" detail={params.kind === 'membership' ? `Your ${plan.name} membership with ${club.name} is active. Your gym access and renewal details are in Memberships.` : `${classItem?.title} is in your upcoming bookings with ${club.name}. ${classAccess?.isIncluded ? 'This session was included with your membership.' : `Your ${classAccess?.label.toLowerCase() ?? 'drop-in'} booking was confirmed for ${amount}.`}`} /><View style={{ marginTop: 18 }}><PrimaryButton label={params.kind === 'membership' ? 'Open daily hub' : 'View bookings'} icon="arrow-right" onPress={() => router.replace(params.kind === 'membership' ? '/(tabs)' : '/bookings')} /></View></Page></View>;
  if (alreadyOwned) return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Checkout" onBack={() => router.back()} /><Page><EmptyState icon="check-circle" title={params.kind === 'membership' ? 'You already have access' : 'You already reserved this class'} detail={params.kind === 'membership' ? `Your active membership with ${club.name} is ready to manage.` : 'This session is already in your upcoming bookings.'} /><View style={{ marginTop: 18 }}><PrimaryButton label={params.kind === 'membership' ? 'Manage membership' : 'View booking'} icon="arrow-right" onPress={() => router.replace(params.kind === 'membership' ? '/membership' : '/bookings')} /></View></Page></View>;
  if (unavailable || status === 'unavailable') return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Checkout" onBack={() => router.back()} /><Page><EmptyState icon="calendar" title="This class is full" detail={`${club.name} no longer has a space in this session. Browse another class or join the next available time.`} /><View style={{ marginTop: 18 }}><PrimaryButton label="Browse this gym’s classes" icon="calendar" onPress={() => router.replace('/club/' + club.id)} /></View></Page></View>;
  if (status === 'offline') return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Gym confirmation needed" onBack={() => setStatus('review')} /><Page><EmptyState icon="calendar" title="We couldn’t reach this gym" detail={`No reservation or membership purchase was completed. Reconnect and confirm directly with ${club.name}.`} /><View style={{ marginTop: 18 }}><PrimaryButton label="Try again" icon="arrow-right" onPress={() => { completionLocked.current = false; setStatus('review'); }} /></View></Page></View>;
  if (status === 'failed') return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Payment not completed" onBack={() => setStatus('review')} /><Page><EmptyState icon="x" title="Your purchase was not completed" detail="No payment was made and your gym membership or class reservation has not changed. Check your payment details and try again." /><View style={{ marginTop: 18 }}><PrimaryButton label="Try checkout again" icon="arrow-right" onPress={() => { completionLocked.current = false; setStatus('review'); }} /></View><Pressable onPress={() => router.back()} style={styles.cancel}><Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Cancel and return to the gym</Text></Pressable></Page></View>;

  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Review purchase" onBack={() => router.back()} /><Page contentStyle={{ paddingTop: 4 }}><Text style={[uiStyles.screenTitle, { color: colors.foreground }]}>Confirm with {club.name}</Text><Text style={[uiStyles.screenDetail, { color: colors.mutedForeground }]}>You are buying a {params.kind === 'membership' ? 'gym membership' : 'class reservation'} directly from this gym. GYMX helps you manage it in one place.</Text>{priceUpdateNotice ? <View testID="checkout-price-updated" style={[styles.priceUpdate, { backgroundColor: colors.primarySoft }]}><Icon name="check-circle" size={17} color={colors.foreground} /><Text style={[styles.priceUpdateText, { color: colors.foreground }]}>{priceUpdateNotice}</Text></View> : null}<View style={[styles.orderCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.orderIcon, { backgroundColor: colors.primarySoft }]}><Icon name={params.kind === 'membership' ? 'credit-card' : 'calendar'} size={22} /></View><Text style={[styles.orderTitle, { color: colors.foreground }]}>{title}</Text><Text style={[styles.orderClub, { color: colors.primaryText }]}>{club.name}</Text>{params.kind === 'membership' ? <Text style={[styles.orderDetail, { color: colors.mutedForeground }]}>{plan.access} · {plan.tier === 'vip' ? 'VIP access includes specialty sessions.' : 'Standard access includes regular classes and discounted add-ons.'} · Renews monthly until cancelled with the gym.</Text> : <><View style={[styles.accessLine, { backgroundColor: classAccess?.isIncluded ? colors.primarySoft : colors.surfaceMuted }]}><Text style={[styles.accessLineText, { color: colors.foreground }]}>{classAccess?.label} · {classAccess?.detail}</Text></View><Text style={[styles.orderDetail, { color: colors.mutedForeground }]}>{classItem?.date} · {classItem?.time} · {classItem?.room}</Text></>}<View style={[styles.priceLine, { borderTopColor: colors.border }]}><Text style={[styles.totalLabel, { color: colors.foreground }]}>{classAccess?.isIncluded ? 'Included today' : 'Due today'}</Text><Text style={[styles.total, { color: colors.foreground }]}>{amount}{params.kind === 'membership' ? ' / month' : ''}</Text></View></View>{!classAccess?.isIncluded || params.kind === 'membership' ? <><SectionHeading label="Payment method" /><View style={[styles.paymentMethod, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><Icon name="credit-card" size={19} color={colors.foreground} /><View style={{ flex: 1 }}><Text style={[styles.paymentTitle, { color: colors.foreground }]}>Demo card ending 4242</Text><Text style={[styles.paymentDetail, { color: colors.mutedForeground }]}>A local checkout preview — no real card will be charged.</Text></View></View></> : null}<View style={[styles.policy, { backgroundColor: colors.surfaceMuted }]}><Text style={[styles.policyTitle, { color: colors.foreground }]}>Before you confirm</Text><Text style={[styles.policyCopy, { color: colors.mutedForeground }]}>Published by {club.name}. Cancel up to 4 hours before class to release your reservation. {params.kind === 'membership' ? 'The gym’s renewal policy applies to this membership.' : 'This booking remains attributed to this gym in your account.'}</Text></View><PrimaryButton testID="confirm-checkout" label={isProcessing ? 'Confirming purchase…' : classAccess?.isIncluded ? 'Confirm included booking' : `Confirm ${amount} purchase`} icon="check" onPress={confirm} />{!classAccess?.isIncluded || params.kind === 'membership' ? <Pressable testID="simulate-payment-failure" onPress={() => setStatus('failed')} style={styles.failureLink}><Text style={[styles.failureLinkText, { color: colors.primaryText }]}>Preview a payment issue</Text></Pressable> : null}<Pressable onPress={() => router.back()} style={styles.cancel}><Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Cancel and return to the gym</Text></Pressable></Page></View>;
}

const styles = {
  orderCard: { borderRadius: 21, borderWidth: 1, padding: 18, marginTop: 20 },
  orderIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 16 },
  orderTitle: { fontSize: 20, fontWeight: '700' as const },
  orderClub: { fontSize: 12, fontWeight: '700' as const, marginTop: 5 },
  orderDetail: { fontSize: 12, lineHeight: 17, marginTop: 11 },
  priceUpdate: { borderRadius: 15, padding: 12, marginTop: 15, flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 8 },
  priceUpdateText: { flex: 1, fontSize: 11, lineHeight: 16, fontWeight: '600' as const },
  accessLine: { alignSelf: 'flex-start' as const, borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6, marginTop: 11 },
  accessLineText: { fontSize: 10, fontWeight: '700' as const },
  priceLine: { borderTopWidth: 1, paddingTop: 14, marginTop: 18, flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'baseline' as const },
  totalLabel: { fontSize: 13, fontWeight: '700' as const },
  total: { fontSize: 21, fontWeight: '700' as const },
  paymentMethod: { borderWidth: 1, minHeight: 69, borderRadius: 17, padding: 13, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11 },
  paymentTitle: { fontSize: 13, fontWeight: '700' as const },
  paymentDetail: { fontSize: 10, lineHeight: 14, marginTop: 3 },
  policy: { borderRadius: 16, padding: 14, marginVertical: 18 },
  policyTitle: { fontSize: 12, fontWeight: '700' as const },
  policyCopy: { fontSize: 11, lineHeight: 16, marginTop: 5 },
  cancel: { alignItems: 'center' as const, padding: 15 },
  cancelText: { fontSize: 12, fontWeight: '700' as const },
  failureLink: { alignItems: 'center' as const, paddingTop: 15 },
  failureLinkText: { fontSize: 11, fontWeight: '700' as const },
};