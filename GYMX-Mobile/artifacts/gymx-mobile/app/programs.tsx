import React from 'react';
import { Alert, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BackHeader, Icon, Page, PrimaryButton, SectionHeading, uiStyles } from '@/components/GymxUI';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

export default function ProgramsScreen() {
  const router = useRouter();
  const colors = useColors();
  const { isProgramReserved, reserveProgram } = useGymx();
  const reserved = isProgramReserved('strength-reset');
  const reserve = () => { reserveProgram('strength-reset'); Alert.alert('You’re in', 'The 6-week Strength Reset is reserved locally for this member-flow demo.'); };
  return <View style={[uiStyles.screen, { backgroundColor: colors.background }]}><BackHeader title="Training blocks" onBack={() => router.back()} /><Page contentStyle={{ paddingTop: 4 }}><View style={[styles.hero, { backgroundColor: colors.foreground }]}><Text style={[styles.overline, { color: colors.primary }]}>RECURRING PROGRAM</Text><Text style={[styles.title, { color: colors.background }]}>6-week Strength Reset</Text><Text style={[styles.detail, { color: colors.foregroundMuted }]}>Build a consistent routine with two guided sessions each week.</Text><View style={styles.heroMeta}><Text style={[styles.heroMetaText, { color: colors.background }]}>Starts 2 March</Text><Text style={[styles.heroMetaText, { color: colors.background }]}>12 places</Text></View></View><SectionHeading label="Your block" /><View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{[['calendar', 'Schedule', 'Tue & Thu · 18:30'], ['user', 'Coach', 'Rahul Verma'], ['map-pin', 'Facility', 'GYMX Westlands'], ['tag', 'Investment', '€88 or 6 class credits']].map(([icon, label, value]) => <View key={label} style={styles.row}><View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}><Icon name={icon as 'calendar' | 'user' | 'map-pin' | 'tag'} size={16} /></View><Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>{label}</Text><Text style={[styles.rowValue, { color: colors.foreground }]}>{value}</Text></View>)}</View><SectionHeading label="What’s included" /><View style={styles.includeList}>{['A two-session weekly training plan', 'Coach-led strength progressions', 'Priority booking for every block session', 'A completion reward in your member wallet'].map((item) => <View key={item} style={styles.include}><Icon name="check-circle" size={17} color={colors.primaryText} /><Text style={[styles.includeText, { color: colors.foreground }]}>{item}</Text></View>)}</View><PrimaryButton label={reserved ? 'Block reserved' : 'Reserve this block'} icon={reserved ? 'check' : 'calendar'} onPress={reserve} /></Page></View>;
}

const styles = {
  hero: { borderRadius: 21, minHeight: 205, padding: 20, justifyContent: 'flex-end' as const },
  overline: { fontSize: 10, letterSpacing: 1.2, fontWeight: '800' as const },
  title: { fontSize: 27, fontWeight: '700' as const, marginTop: 22 },
  detail: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  heroMeta: { flexDirection: 'row' as const, gap: 12, marginTop: 17 },
  heroMetaText: { fontSize: 11, fontWeight: '700' as const },
  infoCard: { borderWidth: 1, borderRadius: 19, paddingHorizontal: 14 },
  row: { minHeight: 57, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.06)' },
  rowIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center' as const, justifyContent: 'center' as const },
  rowLabel: { fontSize: 11, flex: 1 },
  rowValue: { fontSize: 12, fontWeight: '600' as const },
  includeList: { gap: 12, marginBottom: 21 },
  include: { flexDirection: 'row' as const, gap: 9, alignItems: 'center' as const },
  includeText: { fontSize: 12, fontWeight: '600' as const },
};