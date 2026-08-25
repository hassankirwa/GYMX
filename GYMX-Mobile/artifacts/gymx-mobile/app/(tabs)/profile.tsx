import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader, Icon, Page, PrimaryButton, SectionHeading, StatCard, uiStyles } from '@/components/GymxUI';
import { getClub } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function ProfileScreen() {
  const router = useRouter();
  const colors = useColors();
  const { bookings, favorites, gymMemberships, paymentHistory, member, selectedClubId, accessMembershipForClub } = useGymx();
  const activeMemberships = gymMemberships.filter((membership) => membership.status === 'active');
  const dailyGym = selectedClubId ? accessMembershipForClub(selectedClubId) ?? activeMemberships[0] : activeMemberships[0];
  const menu = [
    { label: 'Memberships & payments', detail: `${activeMemberships.length} active · ${paymentHistory[0]?.status ?? 'no payments'}`, icon: 'credit-card' as const, route: '/membership' },
    { label: 'Saved gyms', detail: favorites.length ? `${favorites.length} saved for later` : 'Save gyms as you browse', icon: 'heart' as const, route: '/locations' },
    { label: 'Passes & credits', detail: 'See class passes from your gyms', icon: 'tag' as const, route: '/passes' },
  ];
  return <Page>
    <AppHeader subtitle="Your member account" />
    <View style={uiStyles.profileIntro}><View style={[uiStyles.profileAvatar, { backgroundColor: colors.foreground }]}><Text style={[uiStyles.profileInitial, { color: colors.background }]}>{member.firstName.slice(0, 1).toUpperCase() || 'G'}</Text></View><View style={{ flex: 1 }}><Text style={[uiStyles.profileName, { color: colors.foreground }]}>{member.firstName || 'GYMX member'} {member.lastName}</Text><Text style={[uiStyles.profileEmail, { color: colors.mutedForeground }]}>{member.email || 'Explore nearby gyms anytime'}</Text><View style={styles.location}><Icon name="map-pin" size={12} color={colors.primaryText} /><Text style={[styles.locationText, { color: colors.primaryText }]}>{member.locationLabel || 'Add your location'}</Text></View></View></View>
    <View style={uiStyles.statsRow}><StatCard value={String(activeMemberships.length)} label="active gym plans" /><StatCard value={String(bookings.length)} label="upcoming sessions" accent /></View>
    <SectionHeading label="Your daily gym" action="Switch" onAction={() => router.push('/locations')} />
    {dailyGym ? (() => { const planClub = getClub(dailyGym.clubId); const club = getClub(selectedClubId && accessMembershipForClub(selectedClubId) ? selectedClubId : dailyGym.clubId); const plan = planClub.memberships.find((item) => item.id === dailyGym.planId) ?? planClub.memberships[0]; return <Pressable testID="profile-switch-gym" onPress={() => router.push('/locations')} style={[styles.gymCard, { backgroundColor: colors.foreground }]}><View style={{ flex: 1 }}><Text style={[styles.gymOverline, { color: colors.primary }]}>{dailyGym.tier === 'vip' ? 'VIP DAILY HUB' : 'STANDARD DAILY HUB'}</Text><Text style={[styles.gymPlan, { color: colors.background }]}>{club.name}</Text><Text style={[styles.gymDetail, { color: colors.foregroundMuted }]}>{plan.name} · {plan.access}</Text></View><Icon name="chevron-right" size={19} color={colors.background} /></Pressable>; })() : <PrimaryButton label="Find a gym membership" icon="search" onPress={() => router.push('/locations')} />}
    <SectionHeading label="Account" />
    <View style={[uiStyles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{menu.map((item, index) => <Pressable key={item.label} onPress={() => router.push(item.route)} style={({ pressed }) => [uiStyles.menuRow, index === menu.length - 1 && uiStyles.menuRowLast, { opacity: pressed ? 0.7 : 1 }]}><View style={[uiStyles.menuIcon, { backgroundColor: colors.surfaceMuted }]}><Icon name={item.icon} size={18} /></View><View style={uiStyles.menuCopy}><Text style={[uiStyles.menuLabel, { color: colors.foreground }]}>{item.label}</Text><Text style={[uiStyles.menuDetail, { color: colors.mutedForeground }]}>{item.detail}</Text></View><Icon name="chevron-right" size={17} color={colors.mutedForeground} /></Pressable>)}</View>
    <View style={{ marginTop: 18 }}><PrimaryButton label="Support & FAQs" icon="help-circle" variant="secondary" onPress={() => Alert.alert('GYMX support', 'GYMX can help with your member account. For gym subscriptions, class changes, and refund policies, contact the gym that published the offering.')} /></View>
  </Page>;
}

const styles = {
  location: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4, marginTop: 6 },
  locationText: { fontSize: 11, fontWeight: '700' as const },
  gymCard: { borderRadius: 21, padding: 18, minHeight: 137, flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const },
  gymOverline: { fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.1 },
  gymPlan: { fontSize: 21, fontWeight: '700' as const, marginTop: 17 },
  gymDetail: { fontSize: 11, marginTop: 7, maxWidth: 260 },
};