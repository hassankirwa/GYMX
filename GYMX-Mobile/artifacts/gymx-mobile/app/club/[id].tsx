import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BackHeader, ClassCard, Icon, Page, PrimaryButton, SectionHeading, uiStyles } from '@/components/GymxUI';
import { getClassAccess, getClassesForClub, getClub, imageForKey, TRAINERS } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function ClubDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const { favorites, toggleFavorite, hasMembership, isBooked, availableSpots, onboardingComplete, setPendingCheckout, accessMembershipForClub } = useGymx();
  const club = getClub(id ?? 'westlands');
  const clubClasses = getClassesForClub(club.id);
  const clubTrainers = TRAINERS.filter((trainer) => trainer.clubId === club.id);
  const alreadyJoined = hasMembership(club.id);
  const memberTier = accessMembershipForClub(club.id)?.tier ?? 'guest';
  const choosePlan = (planId: string) => {
    if (alreadyJoined) {
      router.push('/membership');
      return;
    }
    if (!onboardingComplete) {
      setPendingCheckout({ kind: 'membership', clubId: club.id, planId });
      router.push('/join');
      return;
    }
    router.push({ pathname: '/checkout', params: { kind: 'membership', clubId: club.id, planId } });
  };

  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Gym profile" onBack={() => router.back()} /><Page contentStyle={{ paddingTop: 0 }}><View style={uiStyles.detailHero}><Image source={imageForKey(club.imageKey)} style={uiStyles.detailHeroImage} /><View style={uiStyles.detailHeroOverlay}><Text style={[uiStyles.detailEyebrow, { color: colors.primary }]}>{club.category}</Text><Text style={uiStyles.detailHeroTitle}>{club.name}</Text></View></View><View style={uiStyles.detailTitleRow}><View style={{ flex: 1 }}><Text style={[uiStyles.detailTitle, { color: colors.foreground }]}>{club.name}</Text><View style={uiStyles.detailMeta}><Icon name="map-pin" size={14} color={colors.mutedForeground} /><Text style={[uiStyles.detailMetaText, { color: colors.mutedForeground }]}>{club.location} · {club.distance}</Text></View></View><Pressable testID="toggle-club-favorite" onPress={() => toggleFavorite(club.id)} style={styles.favorite}><Icon name="heart" size={21} color={favorites.includes(club.id) ? colors.primary : colors.mutedForeground} /></Pressable></View><Text style={[uiStyles.bodyCopy, { color: colors.mutedForeground, marginTop: 0 }]}>{club.description}</Text><View style={[styles.publishedNote, { backgroundColor: colors.primarySoft }]}><Icon name="check-circle" size={16} color={colors.foreground} /><Text style={[styles.publishedNoteText, { color: colors.foreground }]}>This gym manages these offerings, prices, and availability through GYMX.</Text></View><SectionHeading label="Choose your membership" action={alreadyJoined ? 'Active member' : undefined} />{club.memberships.map((plan) => <View key={plan.id} style={[styles.planCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.planTop}><View style={{ flex: 1 }}><Text style={[styles.planName, { color: colors.foreground }]}>{plan.name}</Text><Text style={[styles.planDescription, { color: colors.mutedForeground }]}>{plan.description}</Text></View><Text style={[styles.planPrice, { color: colors.foreground }]}>{plan.price}<Text style={[styles.planPeriod, { color: colors.mutedForeground }]}> / {plan.period}</Text></Text></View><Text style={[styles.planAccess, { color: colors.primaryText }]}>{plan.tier === 'vip' ? 'VIP · all specialty sessions included' : 'Standard · regular classes included, specialty sessions discounted'}</Text><View style={styles.perks}>{plan.perks.slice(0, 2).map((perk) => <View key={perk} style={styles.perk}><Icon name="check" size={13} color={colors.primaryText} /><Text style={[styles.perkText, { color: colors.mutedForeground }]}>{perk}</Text></View>)}</View><PrimaryButton compact label={alreadyJoined ? 'Manage membership' : `Choose ${plan.name}`} icon={alreadyJoined ? 'chevron-right' : 'arrow-right'} variant={alreadyJoined ? 'secondary' : 'primary'} onPress={() => choosePlan(plan.id)} /></View>)}<SectionHeading label="Classes at this gym" action="Full timetable" onAction={() => router.push('/schedule')} />{clubClasses.map((item) => <ClassCard key={item.id} item={item} access={getClassAccess(item, memberTier)} spots={availableSpots(item.id)} booked={isBooked(item.id)} onPress={() => router.push('/class/' + item.id)} />)}<SectionHeading label="Meet the trainers" action="All trainers" onAction={() => router.push('/trainers')} />{clubTrainers.map((trainer) => <Pressable key={trainer.id} testID={`trainer-${trainer.id}`} onPress={() => router.push('/trainer/' + trainer.id)} style={[styles.trainerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.trainerAvatar, { backgroundColor: colors.primarySoft }]}><Icon name="user" size={19} /></View><View style={{ flex: 1 }}><Text style={[styles.trainerName, { color: colors.foreground }]}>{trainer.name}</Text><Text style={[styles.trainerSpecialty, { color: colors.mutedForeground }]}>{trainer.specialty}</Text><Text style={[styles.trainerSession, { color: colors.primaryText }]}>{trainer.nextSession}</Text></View><Icon name="chevron-right" size={17} color={colors.mutedForeground} /></Pressable>)}<SectionHeading label="Recurring programs" /><Pressable testID="view-recurring-programs" onPress={() => router.push('/programs')} style={[styles.programCard, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><View style={[styles.programIcon, { backgroundColor: colors.primary }]}><Icon name="layers" size={19} color={colors.foreground} /></View><View style={{ flex: 1 }}><Text style={[styles.programName, { color: colors.foreground }]}>{club.name} training block</Text><Text style={[styles.programDetail, { color: colors.mutedForeground }]}>Reserve a structured multi-week plan and see each included session before you commit.</Text></View><Icon name="chevron-right" size={17} color={colors.mutedForeground} /></Pressable><SectionHeading label="Inside this gym" /><View style={uiStyles.amenityWrap}>{club.amenities.map((amenity) => <View key={amenity} style={[uiStyles.amenityPill, { backgroundColor: colors.surfaceMuted }]}><Icon name="check" size={13} color={colors.primary} /><Text style={[uiStyles.amenityText, { color: colors.foreground }]}>{amenity}</Text></View>)}</View></Page></View>;
}

const styles = {
  favorite: { padding: 5 },
  publishedNote: { borderRadius: 14, padding: 12, flexDirection: 'row' as const, gap: 8, marginTop: 15, alignItems: 'flex-start' as const },
  publishedNoteText: { flex: 1, fontSize: 11, lineHeight: 16, fontWeight: '600' as const },
  planCard: { borderRadius: 19, borderWidth: 1, padding: 15, marginBottom: 11 },
  planTop: { flexDirection: 'row' as const, gap: 12 },
  planName: { fontSize: 16, fontWeight: '700' as const },
  planDescription: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  planPrice: { fontSize: 17, fontWeight: '700' as const },
  planPeriod: { fontSize: 10, fontWeight: '400' as const },
  planAccess: { fontSize: 11, fontWeight: '700' as const, marginTop: 13 },
  perks: { gap: 5, marginVertical: 12 },
  perk: { flexDirection: 'row' as const, gap: 5, alignItems: 'center' as const },
  perkText: { fontSize: 11 },
  trainerCard: { minHeight: 82, borderRadius: 17, borderWidth: 1, padding: 12, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11, marginBottom: 10 },
  trainerAvatar: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center' as const, alignItems: 'center' as const },
  trainerName: { fontSize: 14, fontWeight: '700' as const },
  trainerSpecialty: { fontSize: 11, marginTop: 3 },
  trainerSession: { fontSize: 10, fontWeight: '700' as const, marginTop: 6 },
  programCard: { minHeight: 82, borderRadius: 17, borderWidth: 1, padding: 12, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11 },
  programIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const },
  programName: { fontSize: 13, fontWeight: '700' as const },
  programDetail: { fontSize: 11, lineHeight: 15, marginTop: 4 },
};