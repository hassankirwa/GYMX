import React from 'react';
import { ImageBackground, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon, PrimaryButton, uiStyles } from '@/components/GymxUI';
import { useColors } from '@/hooks/useColors';

export default function WelcomeScreen() {
  const router = useRouter();
  const colors = useColors();
  return (
    <View style={[uiStyles.screen, { backgroundColor: colors.background }]}>
      <ImageBackground source={require('@/assets/images/hero-training.jpg')} style={styles.hero} imageStyle={styles.heroImage}>
        <View style={styles.heroShade} />
        <View style={styles.heroCopy}>
          <Text style={[styles.wordmark, { color: colors.primary }]}>GYMX</Text>
          <Text style={[styles.kicker, { color: colors.primary }]}>YOUR LOCAL FITNESS MARKETPLACE</Text>
          <Text style={styles.title}>Find a gym that fits your life.</Text>
          <Text style={styles.detail}>Discover clubs near you, compare their offerings, and book your next reason to move.</Text>
        </View>
      </ImageBackground>
      <View style={styles.body}>
        <View style={styles.promiseRow}>
          <View style={[styles.promiseIcon, { backgroundColor: colors.primarySoft }]}><Icon name="map-pin" size={18} /></View>
          <View style={styles.promiseCopy}><Text style={[styles.promiseTitle, { color: colors.foreground }]}>More gyms. One simple member account.</Text><Text style={[styles.promiseDetail, { color: colors.mutedForeground }]}>See nearby clubs and the classes, trainers, and plans they publish.</Text></View>
        </View>
        <View style={styles.promiseRow}>
          <View style={[styles.promiseIcon, { backgroundColor: colors.primarySoft }]}><Icon name="credit-card" size={18} /></View>
          <View style={styles.promiseCopy}><Text style={[styles.promiseTitle, { color: colors.foreground }]}>Choose what works for you.</Text><Text style={[styles.promiseDetail, { color: colors.mutedForeground }]}>Buy a gym membership or reserve a class directly from each club.</Text></View>
        </View>
        <PrimaryButton label="Create your member account" icon="arrow-right" onPress={() => router.push('/join')} />
        <Pressable testID="browse-without-account" onPress={() => router.replace('/locations')} style={styles.browseButton}><Text style={[styles.browseText, { color: colors.primaryText }]}>Find a location first</Text></Pressable>
        <Text style={[styles.note, { color: colors.mutedForeground }]}>GYMX is the platform. Each gym sets its own memberships, classes, prices, and policies.</Text>
      </View>
    </View>
  );
}

const styles = {
  hero: { height: 405, justifyContent: 'flex-end' as const },
  heroImage: { opacity: 0.92 },
  heroShade: { ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const), backgroundColor: 'rgba(10, 14, 12, 0.58)' },
  heroCopy: { padding: 22, paddingBottom: 28 },
  wordmark: { fontSize: 24, fontWeight: '800' as const, letterSpacing: 2.5 },
  kicker: { fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.2, marginTop: 34 },
  title: { color: '#FFFFFF', fontSize: 34, lineHeight: 38, fontWeight: '700' as const, letterSpacing: -1.2, marginTop: 10 },
  detail: { color: 'rgba(255,255,255,0.76)', fontSize: 14, lineHeight: 21, marginTop: 11, maxWidth: 330 },
  body: { padding: 20, flex: 1, justifyContent: 'center' as const },
  promiseRow: { flexDirection: 'row' as const, gap: 12, marginBottom: 18 },
  promiseIcon: { width: 40, height: 40, borderRadius: 13, justifyContent: 'center' as const, alignItems: 'center' as const },
  promiseCopy: { flex: 1 },
  promiseTitle: { fontSize: 14, fontWeight: '700' as const },
  promiseDetail: { fontSize: 12, lineHeight: 17, marginTop: 4 },
  browseButton: { alignItems: 'center' as const, padding: 16 },
  browseText: { fontSize: 13, fontWeight: '700' as const },
  note: { fontSize: 10, lineHeight: 15, textAlign: 'center' as const, marginTop: 5 },
};