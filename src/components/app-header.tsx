import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/providers/auth-provider";

type Props = { title: string; home?: boolean };

export function AppHeader({ title, home = false }: Props) {
  const { session } = useAuth();
  const [drawer, setDrawer] = useState<"settings" | "profile" | null>(null);
  const close = () => setDrawer(null);

  return (
    <>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open settings" style={styles.iconButton} onPress={() => setDrawer("settings")}>
          <Text style={styles.icon}>☰</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[styles.title, home && styles.brand]}>{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Open profile" style={styles.avatarButton} onPress={() => setDrawer("profile")}>
          <Text style={styles.avatarText}>{(session?.user.email?.[0] ?? "S").toUpperCase()}</Text>
        </Pressable>
      </View>
      <Modal visible={drawer !== null} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <View style={styles.modalRoot}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close drawer" style={styles.scrim} onPress={close} />
          <View style={[styles.panel, drawer === "profile" ? styles.rightPanel : styles.leftPanel]}>
            <View style={styles.panelTop}>
              <Text style={styles.panelTitle}>{drawer === "settings" ? "Settings" : "Your profile"}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
            </View>
            {drawer === "settings" ? (
              <>
                <Text style={styles.panelHint}>Make Salamz work the way you need.</Text>
                {["Appearance", "Language", "Notifications", "Privacy", "Accessibility", "About Salamz"].map((item) => <View key={item} style={styles.menuRow}><Text style={styles.menuText}>{item}</Text><Text style={styles.chevron}>›</Text></View>)}
              </>
            ) : (
              <>
                <View style={styles.profileBlock}><View style={styles.largeAvatar}><Text style={styles.largeAvatarText}>{(session?.user.email?.[0] ?? "S").toUpperCase()}</Text></View><Text style={styles.email}>{session?.user.email ?? "Salamz member"}</Text></View>
                {["Edit profile", "Saved posts", "Bookmarks", "Reading activity", "Account settings"].map((item) => <Pressable key={item} style={styles.menuRow} onPress={() => { close(); if (item === "Edit profile" || item === "Account settings") router.push("/account"); }}><Text style={styles.menuText}>{item}</Text><Text style={styles.chevron}>›</Text></Pressable>)}
                <Pressable style={styles.signOut} onPress={() => { close(); router.push("/account"); }}><Text style={styles.signOutText}>Account & sign out</Text></Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  iconButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#28262C", alignItems: "center", justifyContent: "center" },
  icon: { color: "#E1F2FE", fontSize: 20 },
  title: { color: "#E1F2FE", fontSize: 21, fontWeight: "700", textAlign: "center" },
  brand: { color: "#DBFE84", fontSize: 27 },
  avatarButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  modalRoot: { flex: 1, justifyContent: "center", padding: 18 },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(8, 12, 10, 0.64)" },
  panel: { width: "88%", maxWidth: 390, minHeight: "72%", maxHeight: "88%", borderRadius: 26, padding: 22, backgroundColor: "#28262C", borderWidth: 1, borderColor: "rgba(225,242,254,0.14)" },
  leftPanel: { alignSelf: "flex-start" },
  rightPanel: { alignSelf: "flex-end" },
  panelTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  panelTitle: { color: "#E1F2FE", fontSize: 23, fontWeight: "700" },
  closeButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#3A3840", alignItems: "center", justifyContent: "center" },
  closeText: { color: "#E1F2FE", fontSize: 25, lineHeight: 28 },
  panelHint: { color: "#A9A6AF", fontSize: 14, lineHeight: 21, marginBottom: 16 },
  menuRow: { minHeight: 54, borderBottomWidth: 1, borderBottomColor: "rgba(225,242,254,0.10)", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  menuText: { color: "#E1F2FE", fontSize: 15 },
  chevron: { color: "#DBFE84", fontSize: 24 },
  profileBlock: { alignItems: "center", paddingVertical: 20, gap: 12 },
  largeAvatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center" },
  largeAvatarText: { color: "#FFFFFF", fontSize: 30, fontWeight: "700" },
  email: { color: "#A9A6AF", fontSize: 13 },
  signOut: { marginTop: 24, minHeight: 48, borderRadius: 14, backgroundColor: "#0A8754", alignItems: "center", justifyContent: "center" },
  signOutText: { color: "#FFFFFF", fontWeight: "700" },
});