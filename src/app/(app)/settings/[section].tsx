import { useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, Pressable, View } from "react-native";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { AppHeader } from "@/components/app-header";
import { useAppTheme, useThemedStyles, type AppTheme } from "@/providers/theme-provider";

const copy: Record<string, { title: string; description: string }> = {
  appearance: { title: "Appearance", description: "Choose how Salamz looks on your device." },
  language: { title: "Language", description: "Choose the language used throughout Salamz." },
  notifications: { title: "Notifications", description: "Control which reminders and updates you receive." },
  privacy: { title: "Privacy", description: "Manage your visibility and personal information." },
  accessibility: { title: "Accessibility", description: "Adjust reading and interaction preferences." },
  about: { title: "About Salamz", description: "A Muslim-first companion for worship, learning and community." },
  account: { title: "Account settings", description: "Manage your Salamz account and sign-in preferences." },
};
const languages = ["English", "தமிழ்", "සිංහල", "العربية"];
const themes: { label: string; value: AppTheme }[] = [
  { label: "System default", value: "system" },
  { label: "Dark", value: "dark" },
  { label: "Light", value: "light" },
];

export default function SettingsDetailScreen() {
  const themedStyles = useThemedStyles(styles);
  const { section = "appearance" } = useLocalSearchParams<{ section: string }>();
  const key = String(section).toLowerCase();
  const page = copy[key] ?? copy.appearance;
  const { theme, setTheme, colors } = useAppTheme();
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    prayer: true, community: true, product: false, privateProfile: false, activity: true, largerText: false,
  });
  const toggle = (name: string) => setToggles((current) => ({ ...current, [name]: !current[name] }));
  const renderChoice = (label: string, selected: boolean, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} style={[themedStyles.choice, { borderBottomColor: colors.divider }, selected && { backgroundColor: colors.surface, borderColor: colors.primary }]}>
      <Text style={[themedStyles.choiceText, { color: colors.text }, selected && { color: colors.accent, fontWeight: "700" }]}>{label}</Text>
      <Text style={[themedStyles.choiceMark, { color: selected ? colors.accent : colors.subtle }]}>{selected ? "✓" : "○"}</Text>
    </Pressable>
  );
  const renderSwitch = (label: string, detail: string, name: string) => (
    <View key={name} style={themedStyles.settingRow}>
      <View style={themedStyles.settingCopy}><Text style={themedStyles.settingTitle}>{label}</Text><Text style={themedStyles.settingDetail}>{detail}</Text></View>
      <Switch value={!!toggles[name]} onValueChange={() => toggle(name)} trackColor={{ false: "rgba(225,242,254,0.22)", true: "#0A8754" }} thumbColor={toggles[name] ? "#DBFE84" : "#E1F2FE"} />
    </View>
  );

  return (
    <ScrollView style={[themedStyles.screen, { backgroundColor: colors.background }]} contentContainerStyle={themedStyles.content}>
      <Stack.Screen options={{ title: page.title }} />
      <AppHeader title="الإعدادات" />
      <Pressable onPress={() => router.back()} style={themedStyles.back}><Text style={themedStyles.backText}>‹  Settings</Text></Pressable>
      <Text style={[themedStyles.heading, { color: colors.text }]}>{page.title}</Text>
      <Text style={[themedStyles.description, { color: colors.muted }]}>{page.description}</Text>
      {key === "appearance" ? <View style={[themedStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[themedStyles.groupTitle, { color: colors.text }]}>Colour theme</Text>{themes.map((option) => renderChoice(option.label, theme === option.value, () => setTheme(option.value)))}</View> : null}
      {key === "language" ? <View style={themedStyles.card}><Text style={themedStyles.groupTitle}>App language</Text>{languages.map((language) => renderChoice(language, selectedLanguage === language, () => setSelectedLanguage(language)))}<Text style={themedStyles.note}>Arabic source text remains available regardless of your app language.</Text></View> : null}
      {key === "notifications" ? <View style={themedStyles.card}><Text style={themedStyles.groupTitle}>Reminders and updates</Text>{renderSwitch("Prayer reminders", "Get notified about your salah schedule.", "prayer")}{renderSwitch("Mahalla activity", "Updates from communities you have joined.", "community")}{renderSwitch("Product updates", "Occasional Salamz announcements.", "product")}</View> : null}
      {key === "privacy" ? <View style={themedStyles.card}><Text style={themedStyles.groupTitle}>Your privacy</Text>{renderSwitch("Private profile", "Limit profile details visible to other members.", "privateProfile")}{renderSwitch("Show reading activity", "Let you control whether activity appears on your profile.", "activity")}</View> : null}
      {key === "accessibility" ? <View style={themedStyles.card}><Text style={themedStyles.groupTitle}>Reading preferences</Text>{renderSwitch("Larger text", "Increase text size in supported screens.", "largerText")}<Text style={themedStyles.note}>More accessibility controls will be added as the reading experience grows.</Text></View> : null}
      {key === "about" ? <View style={themedStyles.card}><Text style={themedStyles.groupTitle}>سلامز · Salamz</Text><Text style={themedStyles.body}>Built to bring worship, authentic Islamic knowledge and Muslim community into one thoughtful companion.</Text><Text style={themedStyles.note}>Open-source project · Sri Lanka first</Text></View> : null}
      {key === "account" ? <View style={themedStyles.card}><Text style={themedStyles.groupTitle}>Account</Text><Text style={themedStyles.body}>Manage your profile, password, active session and account deletion from one place.</Text><Pressable onPress={() => router.push("/account")} style={themedStyles.action}><Text style={themedStyles.actionText}>Open account management</Text></Pressable><Pressable onPress={() => router.push("/account")} style={[themedStyles.action, themedStyles.secondaryAction]}><Text style={themedStyles.secondaryText}>Manage account & sign out</Text></Pressable></View> : null}
      <Text style={[themedStyles.footer, { color: colors.subtle }]}>{key === "appearance" ? "Your appearance preference is saved on this device and applied throughout Salamz." : "Some preferences are preview controls and are not yet persisted to your account."}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#28262C" },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 44, width: "100%", maxWidth: 660, alignSelf: "center" },
  back: { alignSelf: "flex-start", paddingVertical: 5, marginBottom: 8 },
  backText: { color: "#DBFE84", fontSize: 13, fontWeight: "700" },
  heading: { color: "#E1F2FE", fontSize: 28, fontWeight: "800", marginTop: 6 },
  description: { color: "rgba(225,242,254,0.78)", fontSize: 14, lineHeight: 22, marginTop: 7, marginBottom: 22 },
  card: { backgroundColor: "rgba(225,242,254,0.07)", borderWidth: 1, borderColor: "rgba(225,242,254,0.18)", borderRadius: 19, padding: 17, marginBottom: 14 },
  groupTitle: { color: "#E1F2FE", fontSize: 15, fontWeight: "800", marginBottom: 12 },
  choice: { minHeight: 48, borderBottomWidth: 1, borderBottomColor: "rgba(225,242,254,0.14)", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 },
  choiceSelected: { backgroundColor: "#303B36", borderRadius: 10, paddingHorizontal: 10, borderBottomWidth: 0 },
  choiceText: { color: "rgba(225,242,254,0.88)", fontSize: 14 },
  choiceTextSelected: { color: "#DBFE84", fontWeight: "700" },
  choiceMark: { color: "#DBFE84", fontSize: 17 },
  settingRow: { minHeight: 70, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: "rgba(225,242,254,0.14)" },
  settingCopy: { flex: 1, paddingVertical: 10 },
  settingTitle: { color: "#E1F2FE", fontSize: 14, fontWeight: "700" },
  settingDetail: { color: "rgba(225,242,254,0.68)", fontSize: 12, lineHeight: 17, marginTop: 4 },
  note: { color: "rgba(225,242,254,0.68)", fontSize: 12, lineHeight: 18, marginTop: 13 },
  body: { color: "rgba(225,242,254,0.88)", fontSize: 14, lineHeight: 22 },
  action: { backgroundColor: "#0A8754", padding: 13, borderRadius: 12, alignItems: "center", marginTop: 14 },
  actionText: { color: "#E1F2FE", fontWeight: "800" },
  secondaryAction: { backgroundColor: "rgba(225,242,254,0.10)", borderWidth: 1, borderColor: "rgba(225,242,254,0.22)" },
  secondaryText: { color: "#E1F2FE", fontWeight: "700" },
  footer: { color: "rgba(225,242,254,0.58)", fontSize: 11, lineHeight: 17, marginTop: 14 },
});
