import React, { useState } from 'react';
import { Alert, Image, Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { BackHeader, Icon, Page, PrimaryButton, SectionHeading, uiStyles } from '@/components/GymxUI';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function ProgressScreen() {
  const router = useRouter();
  const colors = useColors();
  const { healthProgress, saveHealthProgress } = useGymx();
  const [weight, setWeight] = useState(healthProgress.weight);
  const [waist, setWaist] = useState(healthProgress.waist);
  const [photoUri, setPhotoUri] = useState<string | null>(healthProgress.photoUri);
  const [permission, requestPermission] = ImagePicker.useMediaLibraryPermissions();

  const choosePhoto = async () => {
    if (!permission?.granted) {
      const requested = await requestPermission();
      if (!requested.granted) return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 0.85 });
    if (!result.canceled) setPhotoUri(result.assets[0]?.uri ?? null);
  };
  const save = () => {
    saveHealthProgress({ weight, waist, photoUri });
    Alert.alert('Progress saved', 'Your measurements are saved locally on this device in the demo.');
  };

  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="My progress" onBack={() => router.back()} /><Page contentStyle={{ paddingTop: 4 }}><View style={[styles.progressHero, { backgroundColor: colors.foreground }]}><View style={styles.heroTitleRow}><View><Text style={[styles.overline, { color: colors.primary }]}>YOUR JOURNEY</Text><Text style={[styles.heroTitle, { color: colors.background }]}>Small steps. Real change.</Text></View><Icon name="activity" size={24} color={colors.primary} /></View><Text style={[styles.heroDetail, { color: colors.foregroundMuted }]}>Updated today · 6 week streak</Text><View style={[styles.streakBar, { backgroundColor: colors.foregroundSoft }]}><View style={[styles.streakFill, { backgroundColor: colors.primary, width: '72%' }]} /></View></View><SectionHeading label="Latest measurements" action="Save changes" onAction={save} /><View style={styles.measureGrid}><View style={[styles.measureBox, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.measureLabel, { color: colors.mutedForeground }]}>WEIGHT</Text><View style={styles.measureInputRow}><TextInput value={weight} onChangeText={setWeight} keyboardType="decimal-pad" style={[styles.measureInput, { color: colors.foreground }]} /><Text style={[styles.measureUnit, { color: colors.mutedForeground }]}>kg</Text></View><Text style={[styles.measureTrend, { color: colors.primaryText }]}>−1.8 kg this month</Text></View><View style={[styles.measureBox, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.measureLabel, { color: colors.mutedForeground }]}>WAIST</Text><View style={styles.measureInputRow}><TextInput value={waist} onChangeText={setWaist} keyboardType="decimal-pad" style={[styles.measureInput, { color: colors.foreground }]} /><Text style={[styles.measureUnit, { color: colors.mutedForeground }]}>cm</Text></View><Text style={[styles.measureTrend, { color: colors.primaryText }]}>−2 cm this month</Text></View></View><SectionHeading label="Progress photos" action="Add photo" onAction={choosePhoto} /><Pressable onPress={choosePhoto} style={[styles.photoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{photoUri ? <Image source={{ uri: photoUri }} style={styles.photoPreview} /> : <><View style={[styles.photoIcon, { backgroundColor: colors.primarySoft }]}><Icon name="camera" size={21} color={colors.foreground} /></View><Text style={[styles.photoTitle, { color: colors.foreground }]}>Add your first progress photo</Text><Text style={[styles.photoDetail, { color: colors.mutedForeground }]}>Stored only on this device in the local demo.</Text></>}</Pressable><SectionHeading label="Journey snapshot" /><View style={[styles.snapshot, { backgroundColor: colors.surface, borderColor: colors.border }]}>{[['Sessions completed', '18', 'this month'], ['Strength score', '+14%', 'since joining'], ['Current streak', '6 weeks', 'keep it going']].map(([label, value, detail]) => <View key={label} style={styles.snapshotRow}><Text style={[styles.snapshotLabel, { color: colors.mutedForeground }]}>{label}</Text><Text style={[styles.snapshotValue, { color: colors.foreground }]}>{value}</Text><Text style={[styles.snapshotDetail, { color: colors.mutedForeground }]}>{detail}</Text></View>)}</View></Page></View>;
}

const styles = {
  progressHero: { borderRadius: 21, padding: 19, minHeight: 170 },
  heroTitleRow: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'flex-start' as const },
  overline: { fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.2 },
  heroTitle: { fontSize: 24, fontWeight: '700' as const, marginTop: 23, maxWidth: 235 },
  heroDetail: { fontSize: 12, marginTop: 13 },
  streakBar: { height: 6, borderRadius: 4, overflow: 'hidden' as const, marginTop: 18 },
  streakFill: { height: 6, borderRadius: 4 },
  measureGrid: { flexDirection: 'row' as const, gap: 10 },
  measureBox: { flex: 1, minHeight: 121, borderRadius: 17, borderWidth: 1, padding: 13 },
  measureLabel: { fontSize: 9, fontWeight: '700' as const, letterSpacing: 0.8 },
  measureInputRow: { flexDirection: 'row' as const, alignItems: 'baseline' as const, marginTop: 10 },
  measureInput: { fontSize: 24, fontWeight: '700' as const, padding: 0, minWidth: 70 },
  measureUnit: { fontSize: 12 },
  measureTrend: { fontSize: 10, marginTop: 11 },
  photoCard: { minHeight: 168, borderRadius: 19, borderWidth: 1, borderStyle: 'dashed' as const, alignItems: 'center' as const, justifyContent: 'center' as const, padding: 20 },
  photoIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 12 },
  photoTitle: { fontSize: 14, fontWeight: '700' as const, textAlign: 'center' as const },
  photoDetail: { fontSize: 11, textAlign: 'center' as const, marginTop: 6 },
  photoPreview: { width: 120, height: 148, borderRadius: 14 },
  snapshot: { borderRadius: 19, borderWidth: 1, paddingHorizontal: 15 },
  snapshotRow: { minHeight: 58, flexDirection: 'row' as const, alignItems: 'center' as const, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.06)', gap: 7 },
  snapshotLabel: { flex: 1, fontSize: 12 },
  snapshotValue: { fontSize: 14, fontWeight: '700' as const },
  snapshotDetail: { fontSize: 10, width: 78, textAlign: 'right' as const },
};