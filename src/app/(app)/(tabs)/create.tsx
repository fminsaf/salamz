import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "@/providers/theme-provider";
import { router } from "expo-router";
import { AppHeader } from "@/components/app-header";

const options = [
  { icon: "＋", title: "Create a post", detail: "Share something with the feed", route: "/create/post" },
  { icon: "۞", title: "Share a Quran verse", detail: "Share a verse with its reference", route: "/create/quran" },
  { icon: "◈", title: "Share a Hadith", detail: "Share a narration with its source", route: "/create/hadith" },
  { icon: "؟", title: "Ask a question", detail: "Start a thoughtful community discussion", route: "/create/question" },
  { icon: "⌂", title: "Post to Mahalla", detail: "Share with one of your communities", route: "/create/mahalla" },
];

export default function CreateScreen() {
  const themedStyles = useThemedStyles(styles);
  return (
    <ScrollView style={themedStyles.screen} contentContainerStyle={themedStyles.content}>
      <AppHeader title="إنشاء" />
      <Text style={themedStyles.heading}>Create something beneficial</Text>
      <Text style={themedStyles.subheading}>Share knowledge and keep the conversation useful, respectful and rooted in reliable sources.</Text>
      {options.map((option) => <Pressable key={option.title} style={themedStyles.option} onPress={() => router.push(option.route as never)}><View style={themedStyles.iconWrap}><Text style={themedStyles.icon}>{option.icon}</Text></View><View style={themedStyles.optionBody}><Text style={themedStyles.optionTitle}>{option.title}</Text><Text style={themedStyles.detail}>{option.detail}</Text></View><Text style={themedStyles.arrow}>›</Text></Pressable>)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#28262C" },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36, maxWidth: 620, width: "100%", alignSelf: "center" },
  heading: { color: "#E1F2FE", fontSize: 26, lineHeight: 34, fontWeight: "700", marginTop: 10 },
  subheading: { color: "rgba(225,242,254,0.78)", fontSize: 14, lineHeight: 22, marginTop: 8, marginBottom: 24 },
  option: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 17, backgroundColor: "rgba(225,242,254,0.07)", marginBottom: 11 },
  iconWrap: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center" },
  icon: { color: "#DBFE84", fontSize: 23 },
  optionBody: { flex: 1 },
  optionTitle: { color: "#E1F2FE", fontSize: 14, fontWeight: "700" },
  detail: { color: "rgba(225,242,254,0.78)", fontSize: 12, marginTop: 4 },
  arrow: { color: "#DBFE84", fontSize: 25 },
});