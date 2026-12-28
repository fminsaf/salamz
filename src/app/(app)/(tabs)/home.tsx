import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { useThemedStyles } from "@/providers/theme-provider";
import { router } from "expo-router";
import { AppHeader } from "@/components/app-header";

const actions = [
  { icon: "◷", title: "Prayer times", detail: "Your daily salah schedule" },
  { icon: "⌖", title: "Qibla", detail: "Find the direction of prayer" },
  { icon: "☾", title: "Hijri calendar", detail: "Dates and Islamic occasions" },
  { icon: "✧", title: "Daily adhkar", detail: "Remember Allah throughout your day" },
];

export default function HomeScreen() {
  const themedStyles = useThemedStyles(styles);
  return (
    <ScrollView style={themedStyles.screen} contentContainerStyle={themedStyles.content} showsVerticalScrollIndicator={false}>
      <AppHeader title="سلامز" home />
      <View style={themedStyles.greeting}><Text style={themedStyles.eyebrow}>ASSALAMU ALAIKUM</Text><Text style={themedStyles.heading}>A companion for your Deen.</Text><Text style={themedStyles.subheading}>Your worship, learning and community — together in one place.</Text></View>
      <View style={themedStyles.prayerCard}><Text style={themedStyles.cardEyebrow}>TODAY’S WORSHIP</Text><Text style={themedStyles.prayerTitle}>Make space for what matters.</Text><Text style={themedStyles.prayerCopy}>Prayer times and local schedules will appear here once your location is set.</Text><Pressable style={themedStyles.lightButton} onPress={() => router.push("/library")}><Text style={themedStyles.lightButtonText}>Explore Islamic library</Text></Pressable></View>
      <View style={themedStyles.sectionHeading}><Text style={themedStyles.sectionTitle}>Daily essentials</Text><Text style={themedStyles.sectionNote}>A few useful steps for today</Text></View>
      <View style={themedStyles.actionGrid}>{actions.map((item) => <View key={item.title} style={themedStyles.actionCard}><Text style={themedStyles.actionIcon}>{item.icon}</Text><Text style={themedStyles.actionTitle}>{item.title}</Text><Text style={themedStyles.actionDetail}>{item.detail}</Text></View>)}</View>
      <View style={themedStyles.sectionHeading}><Text style={themedStyles.sectionTitle}>Stay connected</Text></View>
      <Pressable style={themedStyles.communityCard} onPress={() => router.push("/mahalla")}><View><Text style={themedStyles.communityTitle}>Your Mahalla</Text><Text style={themedStyles.communityCopy}>Learn, share and support your local Muslim community.</Text></View><Text style={themedStyles.arrow}>→</Text></Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#28262C" },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36, maxWidth: 620, width: "100%", alignSelf: "center" },
  greeting: { marginTop: 8, marginBottom: 22 },
  eyebrow: { color: "#DBFE84", fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
  heading: { color: "#E1F2FE", fontSize: 30, lineHeight: 38, fontWeight: "700", marginTop: 10 },
  subheading: { color: "rgba(225,242,254,0.88)", fontSize: 15, lineHeight: 23, marginTop: 8 },
  prayerCard: { borderRadius: 22, padding: 22, backgroundColor: "#0A8754", marginBottom: 28 },
  cardEyebrow: { color: "#DBFE84", fontSize: 10, letterSpacing: 1.3, fontWeight: "800" },
  prayerTitle: { color: "#E1F2FE", fontSize: 22, fontWeight: "700", marginTop: 10 },
  prayerCopy: { color: "#E1F2FE", fontSize: 13, lineHeight: 20, marginTop: 8 },
  lightButton: { alignSelf: "flex-start", backgroundColor: "#DBFE84", paddingHorizontal: 15, paddingVertical: 11, borderRadius: 12, marginTop: 18 },
  lightButtonText: { color: "#28262C", fontWeight: "800", fontSize: 13 },
  sectionHeading: { marginBottom: 13, marginTop: 4 },
  sectionTitle: { color: "#E1F2FE", fontSize: 19, fontWeight: "700" },
  sectionNote: { color: "rgba(225,242,254,0.78)", fontSize: 12, marginTop: 4 },
  actionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 26 },
  actionCard: { width: "48%", flexGrow: 1, minHeight: 128, borderRadius: 17, padding: 15, backgroundColor: "rgba(225,242,254,0.07)", borderWidth: 1, borderColor: "rgba(225,242,254,0.08)" },
  actionIcon: { color: "#DBFE84", fontSize: 22, marginBottom: 10 },
  actionTitle: { color: "#E1F2FE", fontSize: 14, fontWeight: "700" },
  actionDetail: { color: "rgba(225,242,254,0.78)", fontSize: 11, lineHeight: 16, marginTop: 5 },
  communityCard: { backgroundColor: "rgba(225,242,254,0.07)", borderRadius: 17, padding: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  communityTitle: { color: "#DBFE84", fontSize: 16, fontWeight: "700" },
  communityCopy: { color: "rgba(225,242,254,0.88)", fontSize: 12, lineHeight: 18, marginTop: 5, maxWidth: 260 },
  arrow: { color: "#DBFE84", fontSize: 24 },
});