import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useThemedStyles } from "@/providers/theme-provider";
import { router } from "expo-router";
import { useAuth } from "@/providers/auth-provider";

type Props = { title: string; home?: boolean };
type MenuItem = { label: string; route: string };

const settingsItems: MenuItem[] = [
  { label: "Appearance", route: "/settings/appearance" },
  { label: "Language", route: "/settings/language" },
  { label: "Notifications", route: "/settings/notifications" },
  { label: "Privacy", route: "/settings/privacy" },
  { label: "Accessibility", route: "/settings/accessibility" },
  { label: "About Salamz", route: "/settings/about" },
];
const profileItems: MenuItem[] = [
  { label: "Edit profile", route: "/profile-tools/edit" },
  { label: "Saved posts", route: "/profile-tools/saved" },
  { label: "Bookmarks", route: "/profile-tools/bookmarks" },
  { label: "Reading activity", route: "/profile-tools/activity" },
  { label: "Account settings", route: "/settings/account" },
];

export function AppHeader({ title, home = false }: Props) {
  const themedStyles = useThemedStyles(styles);
  const { session } = useAuth();
  const { width } = useWindowDimensions();
  const [drawer, setDrawer] = useState<"settings" | "profile" | null>(null);
  const close = () => setDrawer(null);
  const openRoute = (route: string) => {
    close();
    router.push(route as never);
  };
  const compact = width < 520;

  return (
    <>
      <View style={themedStyles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open settings" style={themedStyles.iconButton} onPress={() => setDrawer("settings")}>
          <Text style={themedStyles.icon}>☰</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[themedStyles.title, home && themedStyles.brand]}>{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Open profile" style={themedStyles.avatarButton} onPress={() => setDrawer("profile")}>
          <Text style={themedStyles.avatarText}>{(session?.user.email?.[0] ?? "S").toUpperCase()}</Text>
        </Pressable>
      </View>
      <Modal visible={drawer !== null} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <View style={themedStyles.modalRoot}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close drawer" style={themedStyles.scrim} onPress={close} />
          <View style={[themedStyles.panel, compact ? themedStyles.compactPanel : themedStyles.widePanel, drawer === "profile" ? themedStyles.rightPanel : themedStyles.leftPanel]}>
            <View style={themedStyles.panelTop}>
              <View>
                <Text style={themedStyles.panelEyebrow}>{drawer === "settings" ? "PERSONALISE" : "YOUR SPACE"}</Text>
                <Text style={themedStyles.panelTitle}>{drawer === "settings" ? "Settings" : "Your profile"}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={themedStyles.closeButton}><Text style={themedStyles.closeText}>×</Text></Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={themedStyles.panelScroll}>
            {drawer === "settings" ? (
              <>
                <Text style={themedStyles.panelHint}>Make Salamz work the way you need.</Text>
                {settingsItems.map((item) => <Pressable key={item.label} style={themedStyles.menuRow} onPress={() => openRoute(item.route)}><Text style={themedStyles.menuText}>{item.label}</Text><Text style={themedStyles.chevron}>›</Text></Pressable>)}
              </>
            ) : (
              <>
                <View style={themedStyles.profileBlock}>
                  <View style={themedStyles.largeAvatar}><Text style={themedStyles.largeAvatarText}>{(session?.user.email?.[0] ?? "S").toUpperCase()}</Text></View>
                  <Text style={themedStyles.email}>{session?.user.email ?? "Salamz member"}</Text>
                  <Pressable style={themedStyles.profileEdit} onPress={() => openRoute("/profile-tools/edit")}><Text style={themedStyles.profileEditText}>View and edit profile</Text></Pressable>
                </View>
                {profileItems.map((item) => <Pressable key={item.label} style={themedStyles.menuRow} onPress={() => openRoute(item.route)}><Text style={themedStyles.menuText}>{item.label}</Text><Text style={themedStyles.chevron}>›</Text></Pressable>)}
                <Pressable style={themedStyles.signOut} onPress={() => openRoute("/settings/account")}><Text style={themedStyles.signOutText}>Account & sign out</Text></Pressable>
              </>
            )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  iconButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: "rgba(225,242,254,0.10)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(225,242,254,0.2)" },
  icon: { color: "#E1F2FE", fontSize: 20 },
  title: { color: "#E1F2FE", fontSize: 21, fontWeight: "700", textAlign: "center" },
  brand: { color: "#DBFE84", fontSize: 27 },
  avatarButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#DBFE84" },
  avatarText: { color: "#E1F2FE", fontSize: 17, fontWeight: "700" },
  modalRoot: { flex: 1, paddingHorizontal: 10, paddingTop: 66, alignItems: "stretch" },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(40,38,44,0.72)" },
  panel: { minHeight: 300, maxHeight: "90%", borderRadius: 24, padding: 22, backgroundColor: "#28262C", borderWidth: 1, borderColor: "rgba(225,242,254,0.22)", shadowColor: "#28262C", shadowOpacity: 0.28, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 18 },
  compactPanel: { width: "100%" },
  widePanel: { width: "100%", maxWidth: 390 },
  leftPanel: { alignSelf: "flex-start" },
  rightPanel: { alignSelf: "flex-end" },
  panelScroll: { paddingBottom: 4 },
  panelTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  panelEyebrow: { color: "#DBFE84", fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginBottom: 5 },
  panelTitle: { color: "#E1F2FE", fontSize: 23, fontWeight: "700" },
  closeButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(225,242,254,0.14)", alignItems: "center", justifyContent: "center" },
  closeText: { color: "#E1F2FE", fontSize: 25, lineHeight: 28 },
  panelHint: { color: "rgba(225,242,254,0.78)", fontSize: 14, lineHeight: 21, marginBottom: 14 },
  menuRow: { minHeight: 54, borderBottomWidth: 1, borderBottomColor: "rgba(225,242,254,0.14)", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  menuText: { color: "#E1F2FE", fontSize: 15, fontWeight: "600" },
  chevron: { color: "#DBFE84", fontSize: 24 },
  profileBlock: { alignItems: "center", paddingVertical: 14, gap: 10, borderRadius: 18, backgroundColor: "rgba(10,135,84,0.18)", marginBottom: 12 },
  largeAvatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#DBFE84" },
  largeAvatarText: { color: "#E1F2FE", fontSize: 30, fontWeight: "700" },
  email: { color: "#E1F2FE", fontSize: 13 },
  profileEdit: { backgroundColor: "#DBFE84", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 9 },
  profileEditText: { color: "#28262C", fontSize: 12, fontWeight: "800" },
  signOut: { marginTop: 18, minHeight: 46, borderRadius: 14, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center" },
  signOutText: { color: "#E1F2FE", fontWeight: "700" },
});
