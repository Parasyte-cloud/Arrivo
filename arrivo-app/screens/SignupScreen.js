import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, ActivityIndicator, Pressable, KeyboardAvoidingView, Platform, ScrollView, Modal, Image } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Button } from "../components/UI";
import { GradientBackground } from "../components/GradientBackground";
import { colors, spacing, tint, isDark } from "../theme/tokens";
import { PrivacyPolicyModal } from "../components/PrivacyPolicyModal";
import { useAuth } from "../context/AuthContext";
import PhoneInput from "../components/PhoneInput";
import { validateOptionalPhone, DEFAULT_DIAL } from "../utils/phoneValidation";
import OAuthButtons, { SHOW_SOCIAL_SIGN_IN } from "../components/OAuthButtons";
import LanguageChips from "../components/LanguageChips";
import ParasyteSignature from "../components/ParasyteSignature";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "zh", label: "中文" },
  { code: "de", label: "Deutsch" },
  { code: "hi", label: "हिन्दी" },
  { code: "es", label: "Español" },
  { code: "pt", label: "Português" },
];

const MAX_AVATAR_BYTES = 4 * 1024 * 1024;

export default function SignupScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const { signup, loginWithGoogle, loginWithApple } = useAuth();
  const [oauthBusy, setOauthBusy] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [passportNumber, setPassportNumber] = useState("");
  // Optional phone number, but it went through a plain text box while the
  // WhatsApp number right below it went through PhoneInput — so the same
  // account could end up holding one number with a country code and one
  // without. Both use the picker now.
  const [phoneDial, setPhoneDial] = useState(DEFAULT_DIAL);
  const [phoneNational, setPhoneNational] = useState("");
  const [whatsappDial, setWhatsappDial] = useState(DEFAULT_DIAL);
  const [whatsappNational, setWhatsappNational] = useState("");
  const [country, setCountry] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const [language, setLanguage] = useState(i18n.language?.startsWith("fr") ? "fr" : "en");
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [avatarUri, setAvatarUri] = useState(null);
  const [avatarDataUrl, setAvatarDataUrl] = useState(null);
  const [avatarError, setAvatarError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const pickAvatar = async () => {
    setAvatarError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setAvatarError(t("signup.pleaseAllowPhotoAccessTo"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (result.canceled || !result.assets || !result.assets[0]) return;
    const asset = result.assets[0];

    if (asset.fileSize && asset.fileSize > MAX_AVATAR_BYTES) {
      setAvatarError(t("signup.pleaseChooseAnImageSmaller"));
      return;
    }
    if (!asset.base64) {
      setAvatarError(t("signup.couldnTReadThatPhoto"));
      return;
    }

    const mime = asset.mimeType || "image/jpeg";
    setAvatarUri(asset.uri);
    setAvatarDataUrl(`data:${mime};base64,${asset.base64}`);
  };

  const submit = async () => {
    setError(null);
    if (!firstName || !lastName || !email || !password) {
      setError(t("signup.requiredFields"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("signup.passwordsDoNotMatch"));
      return;
    }
    const whatsappResult = validateOptionalPhone(whatsappDial, whatsappNational);
    if (!whatsappResult.valid) {
      setError(whatsappResult.message);
      return;
    }
    const phoneResult = validateOptionalPhone(phoneDial, phoneNational);
    if (!phoneResult.valid) {
      setError(phoneResult.message);
      return;
    }
    if (!agreedToTerms) {
      setError(t("signup.mustAgree"));
      return;
    }
    setLoading(true);
    try {
      await signup({
        firstName, lastName, email: email.trim().toLowerCase(), passportNumber,
        phone: phoneResult.full || undefined,
        password, confirmPassword, agreedToTerms, preferredLanguage: language,
        whatsappNumber: whatsappResult.full || undefined, countryOfResidence: country.trim() || undefined,
        avatarDataUrl: avatarDataUrl || undefined,
      });
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Google/Apple both go through the same backend find-or-create endpoint
  // (POST /api/auth/google or /apple) — agreedToTerms is only actually
  // enforced server-side the moment a genuinely new account is created, but
  // the button itself stays disabled until the checkbox above is checked so
  // nobody creates a profile via Google/Apple without ever seeing the data
  // protection notice, same as the password path just above.
  const handleGoogleIdToken = async (idToken) => {
    setError(null);
    setOauthBusy(true);
    try {
      await loginWithGoogle({ idToken, agreedToTerms });
    } catch (e) {
      setError(e.message || "Couldn't sign you in with Google. Please try again.");
    } finally {
      setOauthBusy(false);
    }
  };

  const handleAppleResult = async ({ identityToken, fullName, authorizationCode, error: appleError }) => {
    if (appleError) {
      setError(appleError);
      return;
    }
    setError(null);
    setOauthBusy(true);
    try {
      await loginWithApple({ identityToken, fullName, authorizationCode, agreedToTerms });
    } catch (e) {
      setError(e.message || "Couldn't sign you in with Apple. Please try again.");
    } finally {
      setOauthBusy(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <GradientBackground />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}>
        <Image source={isDark ? require("../assets/wordmark-brand-dark.png") : require("../assets/wordmark-brand.png")} style={styles.brand} resizeMode="contain" />

        <Pressable onPress={pickAvatar} style={styles.avatarPicker}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarPlus}>＋</Text>
          )}
        </Pressable>
        <Text style={styles.avatarLabel}>{t("signup.addProfilePhoto")}</Text>
        {avatarError ? <Text style={styles.error}>{avatarError}</Text> : null}

        <TextInput style={styles.input} placeholder={t("signup.firstName")} placeholderTextColor={colors.textMuted} value={firstName} onChangeText={setFirstName} />
        <TextInput style={styles.input} placeholder={t("signup.lastName")} placeholderTextColor={colors.textMuted} value={lastName} onChangeText={setLastName} />
        <TextInput
          style={styles.input}
          placeholder={t("auth.email")}
          placeholderTextColor={colors.textMuted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          placeholder={t("signup.identificationNumberOptional")}
          placeholderTextColor={colors.textMuted}
          value={passportNumber}
          onChangeText={setPassportNumber}
        />
        <Text style={styles.helperText}>{t("signup.anyGovernmentLicensedIdPassport")}</Text>
        <Text style={styles.label}>{t("auth.phone")} {t("signup.optional")}</Text>
        <PhoneInput
          dial={phoneDial}
          national={phoneNational}
          onChangeDial={setPhoneDial}
          onChangeNational={setPhoneNational}
          placeholder={t("auth.phone")}
        />

        <Text style={styles.label}>{t("signup.whatsappNumber")} {t("signup.optional")}</Text>
        <PhoneInput
          dial={whatsappDial}
          national={whatsappNational}
          onChangeDial={setWhatsappDial}
          onChangeNational={setWhatsappNational}
          placeholder={t("signup.whatsappNumber")}
        />

        <TextInput
          style={styles.input}
          placeholder={`${t("signup.countryOfResidence")} ${t("signup.optional")}`}
          placeholderTextColor={colors.textMuted}
          value={country}
          onChangeText={setCountry}
        />

        <TextInput
          style={styles.input}
          placeholder={t("auth.password")}
          placeholderTextColor={colors.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <TextInput
          style={styles.input}
          placeholder={t("signup.confirmPassword")}
          placeholderTextColor={colors.textMuted}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />

        <Text style={styles.label}>{t("profile.language")}</Text>
        <Pressable style={styles.langSelector} onPress={() => setLangModalVisible(true)}>
          <Text style={styles.langSelectorText}>{LANGUAGES.find((l) => l.code === language)?.label || language}</Text>
          <Text style={styles.langSelectorChevron}>⌄</Text>
        </Pressable>

        <Modal visible={langModalVisible} animationType="slide" transparent onRequestClose={() => setLangModalVisible(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setLangModalVisible(false)}>
            <View style={styles.langModalCard} onStartShouldSetResponder={() => true}>
              <Text style={styles.langModalTitle}>{t("profile.language")}</Text>
              {LANGUAGES.map((l) => (
                <Pressable
                  key={l.code}
                  onPress={() => {
                    setLanguage(l.code);
                    setLangModalVisible(false);
                  }}
                  style={styles.langModalRow}
                >
                  <Text style={[styles.langModalRowText, language === l.code && styles.langModalRowTextActive]}>{l.label}</Text>
                  {language === l.code ? <Text style={styles.langModalCheck}>✓</Text> : null}
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>

        <View style={styles.agreeRow}>
          <Pressable onPress={() => setAgreedToTerms(!agreedToTerms)} style={styles.checkboxTouch}>
            <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]}>
              {agreedToTerms ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
          </Pressable>
          <Text style={styles.agreeText}>
            I agree to RideArrivo's{" "}
            <Text style={styles.agreeLink} onPress={() => setPrivacyModalVisible(true)}>
              {t("signup.dataProtectionAndPrivacyPolicy")}
            </Text>
            .
          </Text>
        </View>

        <PrivacyPolicyModal
          visible={privacyModalVisible}
          onClose={() => setPrivacyModalVisible(false)}
          onAgree={() => {
            setAgreedToTerms(true);
            setPrivacyModalVisible(false);
          }}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={{ height: spacing.sm }} />
        {loading ? (
          <ActivityIndicator color={colors.amber} />
        ) : (
          <Button label={t("auth.createAccount")} onPress={submit} />
        )}

        {SHOW_SOCIAL_SIGN_IN ? (
          <>
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>{t("signup.or")}</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Disabled until the data-protection checkbox above is checked —
            same rule the password path enforces in submit(), just applied
            here too so nobody can create a profile via Google/Apple without
            ever seeing the privacy notice. */}
        <OAuthButtons
          disabled={!agreedToTerms}
          onBlocked={() => setError(t("signup.tickBoxFirst"))}
          busy={oauthBusy}
          onGoogleIdToken={handleGoogleIdToken}
          onGoogleError={setError}
          onAppleResult={handleAppleResult}
        />
        {!agreedToTerms ? (
          <Text style={styles.oauthHint}>{t("signup.checkTheBoxAboveTo")}</Text>
        ) : null}
          </>
        ) : null}

        <Pressable onPress={() => navigation.navigate("Login")} style={{ marginTop: spacing.lg }}>
          <Text style={styles.link}>{t("auth.haveAccount")}</Text>
        </Pressable>
        <LanguageChips />
        <ParasyteSignature />
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  content: { padding: spacing.lg, paddingTop: 60, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "700", color: colors.ink, marginBottom: spacing.lg, textAlign: "center" },
  brand: { width: 220, height: 220 / (2067 / 761), alignSelf: "center", marginBottom: spacing.lg },
  avatarPicker: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: colors.fieldBg,
    alignSelf: "center", alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: tint(0.2), borderStyle: "dashed", overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarPlus: { fontSize: 30, color: colors.textMuted },
  avatarLabel: { color: colors.tealBright, fontSize: 12, fontWeight: "700", textAlign: "center", marginTop: 8, marginBottom: spacing.md },
  input: {
    backgroundColor: colors.fieldBg,
    color: colors.ink,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  label: { color: colors.textMuted, fontSize: 12, marginTop: 4, marginBottom: 8 },
  langSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.fieldBg,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    marginBottom: spacing.md,
  },
  langSelectorText: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  langSelectorChevron: { color: colors.textMuted, fontSize: 16, fontWeight: "700" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  langModalCard: { backgroundColor: colors.cream, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 20, maxHeight: "75%" },
  langModalTitle: { fontWeight: "700", fontSize: 15, color: colors.ink, padding: 20, paddingBottom: 10 },
  langModalRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 14, borderTopWidth: 1, borderTopColor: "#e5e5e5",
  },
  langModalRowText: { color: colors.ink, fontSize: 14 },
  langModalRowTextActive: { color: colors.tealBright, fontWeight: "700" },
  langModalCheck: { color: colors.tealBright, fontSize: 15, fontWeight: "700" },
  helperText: { color: colors.textMuted, fontSize: 11, marginTop: -6, marginBottom: 10 },
  agreeRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: spacing.sm },
  checkboxTouch: { paddingTop: 1 },
  checkbox: {
    width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: tint(0.35),
    alignItems: "center", justifyContent: "center",
  },
  checkboxChecked: { backgroundColor: colors.amber, borderColor: colors.amber },
  checkmark: { color: colors.ink, fontSize: 13, fontWeight: "700" },
  agreeText: { color: colors.textMuted, fontSize: 12.5, flex: 1 },
  agreeLink: { color: colors.tealBright, textDecorationLine: "underline" },
  error: { color: colors.coral, fontSize: 12.5, marginTop: 4, textAlign: "center" },
  link: { color: colors.tealBright, fontSize: 13, fontWeight: "600", textAlign: "center" },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: tint(0.15) },
  dividerText: { color: colors.textMuted, fontSize: 12 },
  oauthHint: { color: colors.textMuted, fontSize: 11, textAlign: "center", marginTop: 8 },
});
