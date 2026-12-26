import { StatusBar } from "expo-status-bar";
import { Redirect, router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/providers/auth-provider";

export default function LandingPage() {
  const { session, loading, recoveryMode } = useAuth();

  if (loading) {
    return <View style={styles.screen} />;
  }

  if (recoveryMode) {
    return <Redirect href="/reset-password" />;
  }

  if (session) {
    return <Redirect href="/home" />;
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>s</Text>
            </View>
            <Text style={styles.brandName}>Salamz</Text>
          </View>

          <View style={styles.hero}>
            <Text style={styles.eyebrow}>YOUR NEIGHBOURHOOD, CONNECTED</Text>
            <Text style={styles.title}>
              A closer neighbourhood starts with a hello.
            </Text>
            <Text style={styles.subtitle}>
              Meet the people around you, share what’s happening, and lend a
              hand when it matters.
            </Text>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                style={styles.primaryButton}
                onPress={() => router.push("/sign-up")}
              >
                <Text style={styles.primaryButtonText}>Join your community</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={styles.secondaryButton}
                onPress={() => router.push("/sign-in")}
              >
                <Text style={styles.secondaryButtonText}>
                  I already have an account
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.highlights}>
            <Text style={styles.highlightsTitle}>Good things grow nearby.</Text>
            <View style={styles.highlight}>
              <View style={styles.highlightDot} />
              <Text style={styles.highlightText}>
                Get to know the people on your block
              </Text>
            </View>
            <View style={styles.highlight}>
              <View style={styles.highlightDot} />
              <Text style={styles.highlightText}>
                Share useful local news and updates
              </Text>
            </View>
            <View style={styles.highlight}>
              <View style={styles.highlightDot} />
              <Text style={styles.highlightText}>
                Find ways to help and support one another
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.footer}>MADE FOR NEIGHBOURS, BY NEIGHBOURS</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F8F5",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
  },
  content: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 64,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "#174C3B",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
  },
  brandName: {
    color: "#173B30",
    fontSize: 21,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  hero: {
    marginBottom: 40,
  },
  eyebrow: {
    color: "#398365",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 16,
  },
  title: {
    color: "#173B30",
    fontSize: 38,
    fontWeight: "700",
    letterSpacing: -1.4,
    lineHeight: 44,
  },
  subtitle: {
    color: "#65746D",
    fontSize: 16,
    lineHeight: 25,
    marginTop: 16,
  },
  actions: {
    gap: 12,
    marginTop: 30,
  },
  primaryButton: {
    minHeight: 56,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: "#174C3B",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryButton: {
    minHeight: 52,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#DCE6DE",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: "#174C3B",
    fontSize: 14,
    fontWeight: "600",
  },
  highlights: {
    padding: 20,
    borderRadius: 18,
    backgroundColor: "#E9F0EA",
    gap: 14,
  },
  highlightsTitle: {
    color: "#173B30",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  highlight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  highlightDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#398365",
  },
  highlightText: {
    flex: 1,
    color: "#52675C",
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    alignSelf: "center",
    color: "#91A098",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.1,
    marginTop: 32,
    textAlign: "center",
  },
});
