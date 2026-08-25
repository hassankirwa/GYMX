import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BackHeader, Icon, Page, SectionHeading, uiStyles } from '@/components/GymxUI';
import { imageForKey } from '@/data/gymx';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function TrainersScreen() {
  const router = useRouter();
  const colors = useColors();
  const { trainers } = useGymx();
  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Trainers" onBack={() => router.back()} /><Page contentStyle={{ paddingTop: 4 }}><Text style={[uiStyles.screenTitle, { color: colors.foreground }]}>Meet your coaches</Text><Text style={[uiStyles.screenDetail, { color: colors.mutedForeground }]}>Find the right coach for the way you want to train.</Text><SectionHeading label="Available this week" />{trainers.map((trainer) => <Pressable key={trainer.id} onPress={() => router.push('/trainer/' + trainer.id)} style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.78 : 1 }]}><Image source={imageForKey(trainer.imageKey)} style={styles.image} /><View style={styles.copy}><Text style={[styles.name, { color: colors.foreground }]}>{trainer.name}</Text><Text style={[styles.specialty, { color: colors.primaryText }]}>{trainer.specialty}</Text><View style={styles.meta}><Icon name="calendar" size={13} color={colors.mutedForeground} /><Text style={[styles.metaText, { color: colors.mutedForeground }]}>{trainer.nextSession}</Text></View><View style={styles.meta}><Icon name="map-pin" size={13} color={colors.mutedForeground} /><Text style={[styles.metaText, { color: colors.mutedForeground }]}>{trainer.club}</Text></View></View><Icon name="chevron-right" size={17} color={colors.mutedForeground} /></Pressable>)}</Page></View>;
}

const styles = {
  card: { minHeight: 116, borderRadius: 5, borderWidth: 1, padding: 10, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11, marginBottom: 11 },
  image: { width: 76, height: 94, borderRadius: 5 },
  copy: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700' as const },
  specialty: { fontSize: 11, fontWeight: '700' as const, marginTop: 4 },
  meta: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5, marginTop: 7 },
  metaText: { fontSize: 10 },
};