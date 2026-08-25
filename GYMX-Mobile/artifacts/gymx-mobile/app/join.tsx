import React, { useState } from 'react';
import { Linking, Platform, Pressable, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { BackHeader, Icon, PrimaryButton, uiStyles } from '@/components/GymxUI';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function JoinScreen() {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { createMember, signInMember, setMemberLocation, pendingCheckout, setPendingCheckout } = useGymx();
  const [mode, setMode] = useState<'create' | 'signin'>('create');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [manualLocation, setManualLocation] = useState('Nairobi');
  const [locationChoice, setLocationChoice] = useState<'device' | 'manual'>('manual');
  const [locationMessage, setLocationMessage] = useState('Use your location to see the closest clubs first.');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [permission, requestPermission] = Location.useForegroundPermissions();

  const useDeviceLocation = async () => {
    try {
      if (Platform.OS === 'web') {
        if (!navigator.geolocation) {
          setLocationMessage('Location is not available here. Add your city instead.');
          return;
        }
        navigator.geolocation.getCurrentPosition(() => {
          setMemberLocation('Near you', 'device');
          setManualLocation('');
          setLocationChoice('device');
          setLocationMessage('Using your current location.');
        }, () => setLocationMessage('We could not access your location. Add your city instead.'));
        return;
      }
      const response = permission?.granted ? permission : await requestPermission();
      if (!response.granted) {
        setLocationMessage(response.canAskAgain ? 'Location is optional. You can try again or enter your city.' : 'Location is blocked. You can open Settings or enter your city.');
        return;
      }
      await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setMemberLocation('Near you', 'device');
      setManualLocation('');
      setLocationChoice('device');
      setLocationMessage('Using your current location.');
    } catch {
      setLocationMessage('We could not access your location. Add your city instead.');
    }
  };

  const submit = async () => {
    if (isSubmitting) return;
    if (!email.trim() || !email.includes('@')) {
      setFormError('Add a valid email so we can create your GYMX member account.');
      return;
    }
    if (password.trim().length < 6) {
      setFormError('Add a password of at least 6 characters.');
      return;
    }
    if (mode === 'create' && (!firstName.trim() || !lastName.trim())) {
      setFormError('Add your first and last name to continue.');
      return;
    }
    setFormError('');
    setIsSubmitting(true);
    const error = mode === 'create'
      ? await createMember({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() }, password)
      : await signInMember(email.trim(), password);
    if (error) {
      setFormError(error);
      setIsSubmitting(false);
      return;
    }
    if (locationChoice === 'manual' && manualLocation.trim()) setMemberLocation(manualLocation.trim(), 'manual');
    const destination = pendingCheckout;
    setPendingCheckout(null);
    if (destination) router.replace({ pathname: '/checkout', params: destination });
    else router.replace('/(tabs)');
    setIsSubmitting(false);
  };

  return (
    <View style={[uiStyles.screen, { backgroundColor: colors.background }]}>
      <BackHeader title={mode === 'create' ? 'Create account' : 'Member sign in'} onBack={() => router.back()} />
      <KeyboardAwareScrollViewCompat contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 30 }} bottomOffset={70}>
        <View style={[styles.hero, { backgroundColor: colors.foreground }]}>
          <Text style={[styles.overline, { color: colors.primary }]}>{mode === 'create' ? 'YOUR GYMX MEMBER ACCOUNT' : 'WELCOME BACK'}</Text>
          <Text style={[styles.title, { color: colors.background }]}>{mode === 'create' ? 'Start with the right gym.' : 'Pick up where you left off.'}</Text>
          <Text style={[styles.detail, { color: colors.foregroundMuted }]}>{mode === 'create' ? 'Browse every club, then pay and book directly with the gym you choose.' : 'Sign in to see your memberships, bookings, and saved gyms.'}</Text>
        </View>
        <View style={styles.switcher}>
          <Pressable onPress={() => setMode('create')} style={[styles.switchItem, mode === 'create' && { backgroundColor: colors.surface }]}><Text style={[styles.switchText, { color: mode === 'create' ? colors.foreground : colors.mutedForeground }]}>New member</Text></Pressable>
          <Pressable onPress={() => setMode('signin')} style={[styles.switchItem, mode === 'signin' && { backgroundColor: colors.surface }]}><Text style={[styles.switchText, { color: mode === 'signin' ? colors.foreground : colors.mutedForeground }]}>I have an account</Text></Pressable>
        </View>
        {mode === 'create' ? <View style={styles.nameRow}><Field testID="member-first-name" label="First name" value={firstName} onChangeText={(value) => { setFirstName(value); setFormError(''); }} placeholder="Alex" colors={colors} /><Field testID="member-last-name" label="Last name" value={lastName} onChangeText={(value) => { setLastName(value); setFormError(''); }} placeholder="Morgan" colors={colors} /></View> : null}
        <Field testID="member-email" label="Email address" value={email} onChangeText={(value) => { setEmail(value); setFormError(''); }} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" colors={colors} />
        <Field testID="member-password" label="Password" value={password} onChangeText={(value) => { setPassword(value); setFormError(''); }} placeholder="At least 6 characters" autoCapitalize="none" secureTextEntry colors={colors} />
        <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Where do you want to train?</Text>
        <View style={[styles.locationInput, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          <Icon name="map-pin" size={17} color={colors.mutedForeground} />
          <TextInput testID="member-location" value={manualLocation} onChangeText={(value) => { setManualLocation(value); setLocationChoice('manual'); }} placeholder="City or neighbourhood" placeholderTextColor={colors.mutedForeground} style={[styles.input, { color: colors.foreground }]} />
        </View>
        <Pressable testID="use-location" onPress={useDeviceLocation} style={({ pressed }) => [styles.locationButton, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
          <Icon name="map-pin" size={16} color={colors.primaryText} /><Text style={[styles.locationButtonText, { color: colors.primaryText }]}>Use my current location</Text>
        </Pressable>
        {permission?.status === 'denied' && !permission.canAskAgain && Platform.OS !== 'web' ? <Pressable onPress={() => Linking.openSettings()}><Text style={[styles.settingsLink, { color: colors.primaryText }]}>Location is blocked · Open Settings</Text></Pressable> : null}
        <Text style={[styles.locationMessage, { color: colors.mutedForeground }]}>{locationMessage}</Text>
        {formError ? <View testID="onboarding-error" accessibilityRole="alert" style={[styles.formError, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><Icon name="x" size={16} color={colors.destructive} /><Text style={[styles.formErrorText, { color: colors.foreground }]}>{formError}</Text></View> : null}
        <PrimaryButton testID={mode === 'create' ? 'create-member-account' : 'member-sign-in'} label={isSubmitting ? 'Opening your account…' : mode === 'create' ? 'Create member account' : 'Sign in'} icon="arrow-right" onPress={submit} />
        <Text style={[styles.legal, { color: colors.mutedForeground }]}>You are creating a member account for discovering and buying gym services. Gyms set their own prices, renewals, and cancellation policies.</Text>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function Field({ testID, label, value, onChangeText, placeholder, keyboardType, autoCapitalize, secureTextEntry, colors }: { testID?: string; label: string; value: string; onChangeText: (value: string) => void; placeholder: string; keyboardType?: 'email-address'; autoCapitalize?: 'none'; secureTextEntry?: boolean; colors: ReturnType<typeof useColors> }) {
  return <View style={styles.field}><Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text><TextInput testID={testID} accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.mutedForeground} keyboardType={keyboardType} autoCapitalize={autoCapitalize} secureTextEntry={secureTextEntry} style={[styles.inputBox, { color: colors.foreground, backgroundColor: colors.surfaceMuted, borderColor: colors.border }]} /></View>;
}

const styles = {
  hero: { borderRadius: 5, padding: 20, minHeight: 184, justifyContent: 'flex-end' as const, marginBottom: 18 },
  overline: { fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.2 },
  title: { fontSize: 27, lineHeight: 31, fontWeight: '700' as const, marginTop: 22 },
  detail: { fontSize: 13, lineHeight: 19, marginTop: 9 },
  switcher: { height: 48, borderRadius: 5, padding: 4, backgroundColor: '#ebe9e2', flexDirection: 'row' as const, marginBottom: 19 },
  switchItem: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 5 },
  switchText: { fontSize: 12, fontWeight: '700' as const },
  nameRow: { flexDirection: 'row' as const, gap: 10 },
  field: { flex: 1, marginBottom: 14 },
  fieldLabel: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 0.8, textTransform: 'uppercase' as const, marginBottom: 7 },
  inputBox: { height: 49, borderRadius: 5, borderWidth: 1, paddingHorizontal: 13, fontSize: 14 },
  locationInput: { height: 49, borderRadius: 5, borderWidth: 1, flexDirection: 'row' as const, alignItems: 'center' as const, paddingHorizontal: 13, gap: 8 },
  input: { flex: 1, fontSize: 14 },
  locationButton: { height: 44, borderRadius: 5, borderWidth: 1, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 7, marginTop: 9 },
  locationButtonText: { fontSize: 12, fontWeight: '700' as const },
  settingsLink: { textAlign: 'center' as const, fontSize: 12, fontWeight: '700' as const, marginTop: 10 },
  locationMessage: { fontSize: 11, lineHeight: 16, textAlign: 'center' as const, marginVertical: 14 },
  formError: { minHeight: 48, borderRadius: 5, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginBottom: 12 },
  formErrorText: { flex: 1, fontSize: 11, lineHeight: 16, fontWeight: '600' as const },
  legal: { fontSize: 10, lineHeight: 15, textAlign: 'center' as const, marginTop: 15 },
};