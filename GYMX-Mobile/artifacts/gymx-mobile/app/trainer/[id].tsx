import React from 'react';
import { Image, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BackHeader, Icon, Page, PrimaryButton, SectionHeading, uiStyles } from '@/components/GymxUI';
import { CLASSES, getClub, getTrainer, imageForKey } from '@/data/gymx';
import { useColors } from '@/hooks/useColors';

export default function TrainerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const trainer = getTrainer(id ?? 'rahul');
  const club = getClub(trainer.clubId);
  const upcoming = CLASSES.find((item) => item.coach === trainer.name);
  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Trainer details" onBack={() => router.back()} /><Page contentStyle={{ paddingTop: 4 }}><Image source={imageForKey(trainer.imageKey)} style={styles.image} /><Text style={[uiStyles.detailTitle, { color: colors.foreground }]}>{trainer.name}</Text><Text style={[styles.specialty, { color: colors.primaryText }]}>{trainer.specialty}</Text><Text style={[uiStyles.bodyCopy, { color: colors.mutedForeground }]}>{trainer.bio}</Text><SectionHeading label="Teaches at" /><View style={[styles.clubCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Icon name="map-pin" size={19} color={colors.primaryText} /><View style={{ flex: 1 }}><Text style={[styles.clubName, { color: colors.foreground }]}>{club.name}</Text><Text style={[styles.clubDetail, { color: colors.mutedForeground }]}>{club.location}</Text></View></View><SectionHeading label="Next session" />{upcoming ? <View style={[styles.sessionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.sessionTitle, { color: colors.foreground }]}>{upcoming.title}</Text><Text style={[styles.sessionDetail, { color: colors.mutedForeground }]}>{upcoming.date} · {upcoming.time} · {upcoming.duration}</Text><Text style={[styles.sessionDetail, { color: colors.primaryText }]}>{upcoming.price} · {upcoming.spots} spaces left</Text><View style={{ marginTop: 14 }}><PrimaryButton label="View class" icon="arrow-right" onPress={() => router.push('/class/' + upcoming.id)} /></View></View> : null}</Page></View>;
}

const styles = {
  image: { width: '100%' as const, height: 270, borderRadius: 22, marginBottom: 18 },
  specialty: { fontSize: 13, fontWeight: '700' as const, marginTop: 7 },
  clubCard: { minHeight: 72, borderRadius: 17, borderWidth: 1, padding: 13, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  clubName: { fontSize: 14, fontWeight: '700' as const },
  clubDetail: { fontSize: 11, marginTop: 4 },
  sessionCard: { borderRadius: 18, borderWidth: 1, padding: 16 },
  sessionTitle: { fontSize: 17, fontWeight: '700' as const },
  sessionDetail: { fontSize: 12, marginTop: 6 },
};