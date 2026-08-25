import React, { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BackHeader, Icon, Page, PrimaryButton, SectionHeading, uiStyles } from '@/components/GymxUI';
import { useColors } from '@/hooks/useColors';

const matrix = [
  '1111111001011111111',
  '1000001011011000001',
  '1011101000011011101',
  '1011101111011011101',
  '1011101001011011101',
  '1000001010011000001',
  '1111111010101111111',
  '0000000011010000000',
  '1101101110010111011',
  '0010110011111100100',
  '1111001101010011110',
  '0100110110101101001',
  '1011011001110110110',
  '0000000010111000000',
  '1111111011101111111',
  '1000001000111000001',
  '1011101111011011101',
  '1011101001011011101',
  '1111111011011111111',
];

export default function AccessScreen() {
  const router = useRouter();
  const colors = useColors();
  const [unlocked, setUnlocked] = useState(false);
  const cells = useMemo(() => matrix.join('').split(''), []);
  const unlock = () => {
    setUnlocked(true);
    Alert.alert('Access preview', 'This local prototype confirms the member flow only. A live door requires a server-issued QR credential and a connected reader.');
  };

  return (
    <View style={[uiStyles.screen, { backgroundColor: colors.background }]}>
      <BackHeader title="Club access" onBack={() => router.back()} />
      <Page contentStyle={{ paddingTop: 2 }}>
        <View style={[styles.hero, { backgroundColor: colors.foreground }]}>
          <Text style={[styles.overline, { color: colors.primary }]}>ACCESS PREVIEW</Text>
          <Text style={[styles.heroTitle, { color: colors.background }]}>See how member entry will work.</Text>
          <Text style={[styles.heroDetail, { color: colors.foregroundMuted }]}>This is a non-scannable demonstration pass for the local prototype.</Text>
        </View>
        <View style={[styles.qrCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
           <View style={styles.qrHeader}><View><Text style={[styles.clubName, { color: colors.foreground }]}>GYMX Westlands</Text><Text style={[styles.clubMeta, { color: colors.mutedForeground }]}>Muthangari Drive · Demo preview</Text></View><View style={[styles.status, { backgroundColor: colors.primarySoft }]}><Icon name="check-circle" size={13} color={colors.foreground} /><Text style={[styles.statusText, { color: colors.foreground }]}>Demo</Text></View></View>
          <View style={[styles.qr, { backgroundColor: colors.background }]}>{cells.map((cell, index) => <View key={String(index)} style={[styles.qrCell, { backgroundColor: cell === '1' ? colors.foreground : colors.background }]} />)}</View>
           <Text style={[styles.qrHint, { color: colors.mutedForeground }]}>Live access will use a rotating credential issued by the GYMX server.</Text>
        </View>
         <PrimaryButton label={unlocked ? 'Access previewed' : 'Preview entry'} icon={unlocked ? 'check' : 'unlock'} onPress={unlock} />
        <SectionHeading label="How it works" />
         <View style={styles.steps}>{[['01', 'Open your pass', 'Your signed-in member profile requests an entry credential.'], ['02', 'Scan at the reader', 'A rotating QR code is validated by the club’s connected reader.'], ['03', 'Enter your club', 'The reader authorizes entry only for an active membership.']].map(([number, title, detail]) => <View key={number} style={styles.step}><View style={[styles.stepNumber, { backgroundColor: colors.primary }]}><Text style={[styles.stepNumberText, { color: colors.foreground }]}>{number}</Text></View><View><Text style={[styles.stepTitle, { color: colors.foreground }]}>{title}</Text><Text style={[styles.stepDetail, { color: colors.mutedForeground }]}>{detail}</Text></View></View>)}</View>
      </Page>
    </View>
  );
}

const styles = {
  hero: { borderRadius: 21, padding: 20, minHeight: 155, justifyContent: 'flex-end' as const, marginBottom: 15 },
  overline: { fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.2 },
  heroTitle: { fontSize: 24, lineHeight: 29, fontWeight: '700' as const, marginTop: 24 },
  heroDetail: { fontSize: 12, lineHeight: 18, marginTop: 7 },
  qrCard: { borderRadius: 21, borderWidth: 1, padding: 17, alignItems: 'center' as const, marginBottom: 13 },
  qrHeader: { width: '100%' as const, flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'flex-start' as const, marginBottom: 16 },
  clubName: { fontSize: 16, fontWeight: '700' as const },
  clubMeta: { fontSize: 11, marginTop: 4 },
  status: { borderRadius: 9, paddingHorizontal: 8, paddingVertical: 6, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4 },
  statusText: { fontSize: 10, fontWeight: '700' as const },
  qr: { width: 215, height: 215, padding: 13, display: 'flex' as const, flexDirection: 'row' as const, flexWrap: 'wrap' as const, alignContent: 'flex-start' as const },
  qrCell: { width: '5.263%' as const, aspectRatio: 1 },
  qrHint: { fontSize: 11, textAlign: 'center' as const, marginTop: 14 },
  steps: { gap: 14 },
  step: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  stepNumber: { width: 32, height: 32, borderRadius: 11, alignItems: 'center' as const, justifyContent: 'center' as const },
  stepNumberText: { fontSize: 10, fontWeight: '800' as const },
  stepTitle: { fontSize: 13, fontWeight: '700' as const },
  stepDetail: { fontSize: 11, marginTop: 3 },
};