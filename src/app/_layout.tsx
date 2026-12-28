import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "@/providers/auth-provider";
import { ThemeProvider, useAppTheme } from "@/providers/theme-provider";
import { StatusBar } from "expo-status-bar";

function RootNavigator() {
  const { session, loading, recoveryMode } = useAuth();
  const { resolvedTheme, colors, ready: themeReady } = useAppTheme();

  if (loading || !themeReady) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={resolvedTheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!session || recoveryMode}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && !recoveryMode}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
