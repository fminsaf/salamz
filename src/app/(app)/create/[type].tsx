import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, Pressable, View } from "react-native";
import { useAppTheme, useThemedStyles } from "@/providers/theme-provider";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { AppHeader } from "@/components/app-header";

const content: Record<string, { title: string; description: string; placeholder: string; action: string }> = {
  post: { title: "Create a post", description: "Share something beneficial with the wider Salamz feed.", placeholder: "Write your post…", action: "Continue to Feed" },
  question: { title: "Ask a question", description: "Start a thoughtful discussion with your Mahalla.", placeholder: "What would you like to ask?", action: "Continue to Mahalla" },
  quran: { title: "Share a Quran verse", description: "Add a verse reference and a reflection. Keep the original text and source clear.", placeholder: "Add a reflection or note…", action: "Open the Quran library" },
  hadith: { title: "Share a Hadith", description: "Include the collection and reference so others can verify the narration.", placeholder: "Add a note about this narration…", action: "Open Hadith & Sunnah" },
  mahalla: { title: "Post to Mahalla", description: "Share an update with members of one of your communities.", placeholder: "Write a community update…", action: "Continue to Mahalla" },
};
export default function CreateActionScreen() {
  const themedStyles = useThemedStyles(styles);\n  const { colors } = useAppTheme();
  const { type = "post" } = useLocalSearchParams<{ type: string }>();
  const key = String(type).toLowerCase();
  const item = content[key] ?? content.post;
  const [draft, setDraft] = useState("");
  const [reference, setReference] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const destination = key === "post" ? "/feed" : key === "quran" || key === "hadith" ? "/library" : "/mahalla";
  const proceed = () => {
    if (!draft.trim() && key !== "quran" && key !== "hadith") {
      Alert.alert("Add some content", "Write a few words before continuing.");
      return;
    }
    setShowPreview(true);
  };
  return (
    <ScrollView style={themedStyles.screen} contentContainerStyle={themedStyles.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: item.title }} />
      <AppHeader title="إنشاء" />
      <Pressable onPress={() => router.back()} style={themedStyles.back}><Text style={themedStyles.backText}>‹  Create</Text></Pressable>
      <Text style={themedStyles.heading}>{item.title}</Text>
      <Text style={themedStyles.description}>{item.description}</Text>
      <View style={themedStyles.card}>
        {(key === "quran" || key === "hadith") ? <><Text style={themedStyles.label}>Reference</Text><TextInput value={reference} onChangeText={setReference} placeholder={key === "quran" ? "Surah and verse" : "Collection and hadith number"} placeholderTextColor={colors.placeholder} style={themedStyles.input} /></> : null}
        <Text style={themedStyles.label}>Your message</Text>
        <TextInput value={draft} onChangeText={setDraft} placeholder={item.placeholder} placeholderTextColor={colors.placeholder} multiline maxLength={2000} textAlignVertical="top" style={[themedStyles.input, themedStyles.message]} />
        <Text style={themedStyles.counter}>{draft.length}/2000</Text>
        <Pressable onPress={proceed} style={themedStyles.primary}><Text style={themedStyles.primaryText}>{item.action}</Text></Pressable>
      </View>
      {showPreview ? <View style={themedStyles.preview}><Text style={themedStyles.previewEyebrow}>DRAFT PREVIEW</Text><Text style={themedStyles.previewTitle}>{item.title}</Text>{reference ? <Text style={themedStyles.reference}>{reference}</Text> : null}<Text style={themedStyles.previewText}>{draft || "Add your reflection or note when you are ready."}</Text><Text style={themedStyles.note}>This is a draft preview. Publishing and canonical Quran/Hadith source selection will be connected in a later feature pass.</Text><Pressable onPress={() => router.replace(destination as never)} style={themedStyles.secondary}><Text style={themedStyles.secondaryText}>Go to {destination === "/feed" ? "Feed" : destination === "/library" ? "Library" : "Mahalla"}</Text></Pressable></View> : null}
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
  label: { color: "#E1F2FE", fontSize: 13, fontWeight: "700", marginBottom: 7, marginTop: 12 },
  input: { backgroundColor: "rgba(225,242,254,0.10)", borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", borderRadius: 12, padding: 13, color: "#E1F2FE", fontSize: 14 },
  message: { minHeight: 150, textAlignVertical: "top" },
  counter: { color: "rgba(225,242,254,0.68)", fontSize: 11, textAlign: "right", marginTop: 7 },
  primary: { minHeight: 46, backgroundColor: "#0A8754", borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, marginTop: 18 },
  primaryText: { color: "#E1F2FE", fontWeight: "800", fontSize: 13 },
  preview: { marginTop: 18, backgroundColor: "rgba(225,242,254,0.07)", borderWidth: 1, borderColor: "rgba(225,242,254,0.18)", borderRadius: 19, padding: 18 },
  previewEyebrow: { color: "#DBFE84", fontSize: 10, fontWeight: "800", letterSpacing: 1.3 },
  previewTitle: { color: "#E1F2FE", fontSize: 17, fontWeight: "800", marginTop: 9 },
  reference: { color: "#DBFE84", fontSize: 12, marginTop: 7 },
  previewText: { color: "rgba(225,242,254,0.88)", fontSize: 14, lineHeight: 22, marginTop: 10 },
  note: { color: "rgba(225,242,254,0.68)", fontSize: 11, lineHeight: 17, marginTop: 14 },
  secondary: { backgroundColor: "rgba(10,135,84,0.22)", borderRadius: 12, padding: 13, alignItems: "center", marginTop: 15 },
  secondaryText: { color: "#DBFE84", fontWeight: "800" },
});
