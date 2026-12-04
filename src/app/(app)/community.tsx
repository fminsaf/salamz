import { StyleSheet, Text, View } from "react-native";

export default function CommunityScreen() {
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>MEET YOUR NEIGHBOURS</Text>
        <Text style={styles.title}>Community</Text>
        <Text style={styles.subtitle}>
          A little closer to the people and places around you.
        </Text>
      </View>

      <View style={styles.emptyState}>
        <Text style={styles.emptyTitle}>Your community is growing</Text>
        <Text style={styles.emptyMessage}>
          Neighbourhood groups and local connections will appear here.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F8F5",
    padding: 24,
    paddingTop: 64,
  },
  header: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  eyebrow: {
    color: "#398365",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  title: {
    color: "#173B30",
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.8,
    marginTop: 10,
  },
  subtitle: {
    color: "#65746D",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 8,
  },
  emptyState: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    marginTop: 32,
    padding: 22,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E8EDE8",
    backgroundColor: "#FFFFFF",
  },
  emptyTitle: {
    color: "#173B30",
    fontSize: 17,
    fontWeight: "700",
  },
  emptyMessage: {
    color: "#65746D",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
});
