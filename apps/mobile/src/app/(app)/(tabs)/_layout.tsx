import { Tabs } from 'expo-router/js-tabs';

/**
 * Home, orders and settings. Navigation is in the side menu (☰ top-left), like inDrive, so the
 * bottom bar is hidden; the tab navigator only keeps these screens alive between switches.
 */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
