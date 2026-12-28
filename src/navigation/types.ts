import type { NavigatorScreenParams } from "@react-navigation/native";

export type MainTabParamList = {
  Jobs: undefined;
  Saved: undefined;
  Applied: undefined;
  Pricing: undefined;
  Account: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  JobDetail: { slug: string };
  Login: undefined;
  Register: undefined;
};
