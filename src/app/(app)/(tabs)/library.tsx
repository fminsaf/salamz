import { ScrollView, Pressable, StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "@/providers/theme-provider";
import { AppHeader } from "@/components/app-header";

const sections = [
  { icon: "۞", title: "Quran", arabic: "القرآن الكريم", description: "Read, listen, reflect and keep your reading progress." },
  { icon: "◈", title: "Hadith & Sunnah", arabic: "الحديث والسنة", description: "Explore narrations with references and grading." },
  { icon: "✧", title: "Duas & Adhkar", arabic: "الأذكار والدعاء", description: "Supplications for everyday moments." },
  { icon: "⌑", title: "Learning", arabic: "التعلم", description: "Articles and guided Islamic learning resources." },
];

export default function LibraryScreen() {
  const themedStyles = useThemedStyles(styles);
  return (
    <ScrollView style={themedStyles.screen} contentContainerStyle={themedStyles.content}>
      <AppHeader title="المكتبة" />
      <Text style={themedStyles.heading}>Islamic library</Text>
      <Text style={themedStyles.subheading}>A trusted place to read, listen and learn. Religious texts will be published with clear sources and references.</Text>
      {sections.map((section) => <Pressable key={section.title} style={themedStyles.card}><View style={themedStyles.iconWrap}><Text style={themedStyles.icon}>{section.icon}</Text></View><View style={themedStyles.cardBody}><Text style={themedStyles.title}>{section.title}</Text><Text style={themedStyles.arabic}>{section.arabic}</Text><Text style={themedStyles.description}>{section.description}</Text></View><Text style={themedStyles.arrow}>›</Text></Pressable>)}
      <Text style={themedStyles.note}>Content availability will grow as verified sources and translation permissions are reviewed.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#28262C" },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36, maxWidth: 620, width: "100%", alignSelf: "center" },
  heading: { color: "#E1F2FE", fontSize: 27, fontWeight: "700", marginTop: 10 },
  subheading: { color: "rgba(225,242,254,0.78)", fontSize: 14, lineHeight: 22, marginTop: 8, marginBottom: 22 },
  card: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 18, backgroundColor: "rgba(225,242,254,0.07)", marginBottom: 11, borderWidth: 1, borderColor: "rgba(225,242,254,0.08)" },
  iconWrap: { width: 48, height: 48, borderRadius: 15, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center" },
  icon: { color: "#DBFE84", fontSize: 23 },
  cardBody: { flex: 1 },
  title: { color: "#E1F2FE", fontSize: 15, fontWeight: "700" },
  arabic: { color: "#DBFE84", fontSize: 13, marginTop: 3 },
  description: { color: "rgba(225,242,254,0.78)", fontSize: 12, lineHeight: 18, marginTop: 5 },
  arrow: { color: "#DBFE84", fontSize: 25 },
  note: { color: "rgba(225,242,254,0.68)", fontSize: 11, lineHeight: 17, marginTop: 12 },
});