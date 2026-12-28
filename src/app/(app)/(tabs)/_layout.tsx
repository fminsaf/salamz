import { NativeTabs } from "expo-router/native-tabs";
import { useAppTheme } from "@/providers/theme-provider";

export default function TabLayout() {
  const { colors } = useAppTheme();

  return (
    <NativeTabs
      backgroundColor={colors.tabBar}
      tintColor={colors.accent}
      iconColor={colors.tabInactive}\n      labelStyle={{ fontSize: 10, fontWeight: "700", color: colors.tabInactive }}
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="feed">
        <NativeTabs.Trigger.Label>Feed</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "newspaper", selected: "newspaper.fill" }} md="dynamic_feed" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="create" prominent>
        <NativeTabs.Trigger.Label>Create</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "plus.circle", selected: "plus.circle.fill" }} md="add_circle" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="mahalla">
        <NativeTabs.Trigger.Label>Mahalla</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person.3", selected: "person.3.fill" }} md="groups" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="library">
        <NativeTabs.Trigger.Label>Library</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "books.vertical", selected: "books.vertical.fill" }} md="local_library" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
