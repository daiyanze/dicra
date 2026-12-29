import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { Share } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { DicranumView } from "./DicranumView";

const URL = process.env.EXPO_PUBLIC_PAGE_URL ?? "http://localhost:3000";
const on = {
  share: (data: unknown) => {
    const message = (data as { message?: unknown } | undefined)?.message;
    if (typeof message === "string") Share.share({ message }).catch(() => {});
  },
  haptic: () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <DicranumView url={URL} on={on} />
    </SafeAreaProvider>
  );
}
