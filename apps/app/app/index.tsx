import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { homeRouteFor, useAuth } from "../src/lib/auth-context";
import { colors } from "../src/ui";

export default function Index() {
  const { isLoading, user } = useAuth();
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.backgroundPale }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return <Redirect href={homeRouteFor(user)} />;
}
