import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BackHeader, EmptyState, Icon, Page, PrimaryButton, SectionHeading, uiStyles } from '@/components/GymxUI';
import { getClub } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function MembershipScreen() {
  const router = useRouter();
  const colors = useColors();
  const { gymMemberships, paymentHistory } = useGymx();
  const activeMemberships = gymMemberships.filter((membership) => membership.status === 'active');
  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Memberships & payments" onBack={() => router.back()} /><Page contentStyle={{ paddingTop: 4 }}><Text style={[uiStyles.screenTitle, { color: colors.foreground }]}>Your gym memberships</Text><Text style={[uiStyles.screenDetail, { color: colors.mutedForeground }]}>Memberships belong to the gym you choose. GYMX keeps the details, bookings, and payment status together.</Text><SectionHeading label="Active memberships" action="Find gyms" onAction={() => router.push('/locations')} />{activeMemberships.length ? activeMemberships.map((membership) => { const club = getClub(membership.clubId); const plan = club.memberships.find((item) => item.id === membership.planId) ?? club.memberships[0]; return <View key={membership.id} style={[styles.memberCard, { backgroundColor: colors.foreground }]}><View style={styles.memberTop}><View><Text style={[styles.memberOverline, { color: colors.primary }]}>{club.name.toUpperCase()}</Text><Text style={[styles.memberPlan, { color: colors.background }]}>{plan.name}</Text></View><Icon name="check-circle" size={21} color={colors.primary} /></View><Text style={[styles.memberAccess, { color: colors.foregroundMuted }]}>{plan.access}</Text><View style={[styles.memberDivider, { backgroundColor: colors.foregroundSoft }]} /><View style={styles.memberFooter}><Text style={[styles.memberRenewal, { color: colors.foregroundMuted }]}>Active · Renews {membership.nextBilling}</Text><Text style={[styles.memberPrice, { color: colors.background }]}>{plan.price}<Text style={[styles.memberPeriod, { color: colors.foregroundMuted }]}> / {plan.period}</Text></Text></View><Pressable onPress={() => Alert.alert(`${club.name} membership`, `For plan changes, cancellations, and billing questions, contact ${club.name}. This local demo records your membership status but does not charge a real card.`)} style={styles.manage}><Text style={[styles.manageText, { color: colors.primary }]}>Manage with this gym</Text><Icon name="chevron-right" size={15} color={colors.primary} /></Pressable></View>; }) : <EmptyState icon="credit-card" title="No gym memberships yet" detail="Compare local gyms and choose the membership that fits your routine." />}
    <SectionHeading label="Payment status" />{paymentHistory.map((payment) => <View key={payment.id} style={[styles.paymentRow, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.paymentIcon, { backgroundColor: payment.status === 'paid' ? colors.primarySoft : colors.surfaceMuted }]}><Icon name={payment.kind === 'membership' ? 'credit-card' : 'calendar'} size={17} /></View><View style={{ flex: 1 }}><Text style={[styles.paymentTitle, { color: colors.foreground }]}>{payment.title}</Text><Text style={[styles.paymentMeta, { color: colors.mutedForeground }]}>{payment.clubName} · {payment.createdAt}</Text></View><View style={{ alignItems: 'flex-end' }}><Text style={[styles.paymentAmount, { color: colors.foreground }]}>{payment.amount}</Text><Text style={[styles.paymentStatus, { color: payment.status === 'paid' ? colors.primaryText : colors.destructive }]}>{payment.status}</Text></View></View>)}<View style={{ marginTop: 18 }}><PrimaryButton label="Find another gym" icon="search" variant="secondary" onPress={() => router.push('/locations')} /></View></Page></View>;
}

const styles = {
  memberCard: { borderRadius: 21, padding: 19, marginBottom: 12 },
  memberTop: { flexDirection: 'row' as const, justifyContent: 'space-between' as const },
  memberOverline: { fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.1 },
  memberPlan: { fontSize: 23, fontWeight: '700' as const, marginTop: 16 },
  memberAccess: { fontSize: 12, marginTop: 9 },
  memberDivider: { height: 1, marginTop: 17 },
  memberFooter: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, marginTop: 13 },
  memberRenewal: { fontSize: 11, flex: 1 },
  memberPrice: { fontSize: 17, fontWeight: '700' as const },
  memberPeriod: { fontSize: 10, fontWeight: '400' as const },
  manage: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4, marginTop: 16 },
  manageText: { fontSize: 11, fontWeight: '700' as const },
  paymentRow: { minHeight: 72, borderRadius: 17, borderWidth: 1, padding: 12, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, marginBottom: 9 },
  paymentIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const },
  paymentTitle: { fontSize: 13, fontWeight: '700' as const },
  paymentMeta: { fontSize: 10, marginTop: 4 },
  paymentAmount: { fontSize: 12, fontWeight: '700' as const },
  paymentStatus: { fontSize: 10, fontWeight: '700' as const, marginTop: 3, textTransform: 'capitalize' as const },
};