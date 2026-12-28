import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, Pressable, View } from "react-native";
import { useAppTheme, useThemedStyles } from "@/providers/theme-provider";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { AppHeader } from "@/components/app-header";
import { useAuth } from "@/providers/auth-provider";

const pages: Record<string, { title: string; description: string }> = {
  edit: { title: "Edit profile", description: "Update the details other members see about you." },
  saved: { title: "Saved posts", description: "Posts you save for another time will appear here." },
  bookmarks: { title: "Bookmarks", description: "Keep your Quran, Hadith and learning references close." },
  activity: { title: "Reading activity", description: "A private overview of your reading and learning." },
};
export default function ProfileToolsScreen() {
  const themedStyles = useThemedStyles(styles);\n  const { colors } = useAppTheme();
  const { section = "saved" } = useLocalSearchParams<{ section: string }>();
  const key = String(section).toLowerCase();
  const page = pages[key] ?? pages.saved;
  const { session } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <ScrollView style={themedStyles.screen} contentContainerStyle={themedStyles.content}>
      <Stack.Screen options={{ title: page.title }} />
      <AppHeader title="الملف الشخصي" />
      <Pressable onPress={() => router.back()} style={themedStyles.back}><Text style={themedStyles.backText}>‹  Profile</Text></Pressable>
      <Text style={themedStyles.heading}>{page.title}</Text>
      <Text style={themedStyles.description}>{page.description}</Text>
      {key === "edit" ? (
        <View style={themedStyles.card}>
          <View style={themedStyles.avatar}><Text style={themedStyles.avatarText}>{(session?.user.email?.[0] ?? "S").toUpperCase()}</Text></View>
          <Text style={themedStyles.label}>Display name</Text>
          <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Your name" placeholderTextColor={colors.placeholder} style={themedStyles.input} />
          <Text style={themedStyles.label}>About you</Text>
          <TextInput value={bio} onChangeText={setBio} placeholder="A short introduction" placeholderTextColor={colors.placeholder} multiline style={[themedStyles.input, themedStyles.bio]} />
          <Pressable onPress={() => setSaved(true)} style={themedStyles.primary}><Text style={themedStyles.primaryText}>{saved ? "Preview saved" : "Save profile preview"}</Text></Pressable>
          <Text style={themedStyles.note}>This screen is currently a UI preview; profile updates will be connected to your Supabase profile next.</Text>
        </View>
      ) : (
        <View style={themedStyles.empty}>
          <Text style={themedStyles.emptyIcon}>{key === "activity" ? "◷" : key === "bookmarks" ? "۞" : "▤"}</Text>
          <Text style={themedStyles.emptyTitle}>{key === "activity" ? "Your learning journey" : key === "bookmarks" ? "Your references, in one place" : "Nothing saved yet"}</Text>
          <Text style={themedStyles.emptyText}>{key === "activity" ? "Your reading progress and activity summary will appear here." : key === "bookmarks" ? "Bookmark a verse, narration or learning resource to find it here." : "Save a useful post from the Feed and return to it whenever you need."}</Text>
          <Pressable onPress={() => router.push(key === "saved" ? "/feed" : "/library")} style={themedStyles.primary}><Text style={themedStyles.primaryText}>{key === "saved" ? "Explore the feed" : "Open the library"}</Text></Pressable>
        </View>
      )}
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
  card: { backgroundColor: "rgba(225,242,254,0.07)", borderWidth: 1, borderColor: "rgba(225,242,254,0.18)", borderRadius: 19, padding: 18 },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center", marginBottom: 18, borderWidth: 2, borderColor: "#DBFE84" },
  avatarText: { color: "#E1F2FE", fontSize: 27, fontWeight: "800" },
  label: { color: "#E1F2FE", fontSize: 13, fontWeight: "700", marginBottom: 7, marginTop: 12 },
  input: { backgroundColor: "rgba(225,242,254,0.10)", borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", borderRadius: 12, padding: 13, color: "#E1F2FE", fontSize: 14 },
  bio: { minHeight: 100, textAlignVertical: "top" },
  primary: { minHeight: 46, backgroundColor: "#0A8754", borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, marginTop: 18 },
  primaryText: { color: "#E1F2FE", fontWeight: "800", fontSize: 13 },
  note: { color: "rgba(225,242,254,0.68)", fontSize: 11, lineHeight: 17, marginTop: 12 },
  empty: { alignItems: "center", backgroundColor: "rgba(225,242,254,0.07)", borderWidth: 1, borderColor: "rgba(225,242,254,0.18)", borderRadius: 19, padding: 24 },
  emptyIcon: { color: "#DBFE84", fontSize: 36, marginBottom: 12 },
  emptyTitle: { color: "#E1F2FE", fontSize: 17, fontWeight: "800", textAlign: "center" },
  emptyText: { color: "rgba(225,242,254,0.78)", fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 8 },
});
